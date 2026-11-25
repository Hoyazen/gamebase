package me.gamebase.service;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.EntryDetailDto;
import me.gamebase.dto.EntrySummaryDto;
import me.gamebase.model.Category;
import me.gamebase.model.Entry;
import me.gamebase.model.EntryDetail;
import me.gamebase.repository.CategoryRepository;
import me.gamebase.repository.EntryDetailRepository;
import me.gamebase.repository.EntryRepository;
import me.gamebase.repository.GameRepository;

// Règles métier sur les fiches : lecture d'une liste et d'une fiche complète.
@Service
@Transactional(readOnly = true)
public class EntryService {

    private final GameRepository gameRepository;
    private final CategoryRepository categoryRepository;
    private final EntryRepository entryRepository;
    private final EntryDetailRepository entryDetailRepository;

    public EntryService(GameRepository gameRepository,
                        CategoryRepository categoryRepository,
                        EntryRepository entryRepository,
                        EntryDetailRepository entryDetailRepository) {
        this.gameRepository = gameRepository;
        this.categoryRepository = categoryRepository;
        this.entryRepository = entryRepository;
        this.entryDetailRepository = entryDetailRepository;
    }

    // Les fiches d'une catégorie, triées par rareté (la plus haute d'abord) puis par nom
    public List<EntrySummaryDto> getEntries(String gameSlug, String categorySlug) {
        Category category = findCategory(gameSlug, categorySlug);
        return entryRepository.findByCategoryIdOrderByRarityDescNameAsc(category.getId()).stream()
                .map(EntrySummaryDto::from)
                .toList();
    }

    // Une fiche complète : données PostgreSQL + détail MongoDB
    public EntryDetailDto getEntry(String gameSlug, String categorySlug, String slug) {
        Category category = findCategory(gameSlug, categorySlug);

        Entry entry = entryRepository.findByCategoryIdAndSlug(category.getId(), slug)
                .orElseThrow(() -> new NotFoundException(
                        "Entry '" + slug + "' not found in category '" + categorySlug + "'"));

        return EntryDetailDto.from(entry, gameSlug, categorySlug, findData(gameSlug, categorySlug, slug));
    }

    // La fiche la plus récente d'une catégorie (date de sortie), avec son détail MongoDB.
    // Optional vide si la catégorie n'existe pas ou si aucune fiche n'a de date :
    // ce n'est pas une erreur, la page jeu cache simplement le bloc "Latest character".
    public Optional<EntryDetailDto> getLatestEntry(String gameSlug, String categorySlug) {
        return categoryRepository.findByGameSlugAndSlug(gameSlug, categorySlug)
                .flatMap(category -> entryRepository
                        .findFirstByCategoryIdAndReleaseDateIsNotNullOrderByReleaseDateDescIdDesc(category.getId()))
                .map(entry -> EntryDetailDto.from(entry, gameSlug, categorySlug,
                        findData(gameSlug, categorySlug, entry.getSlug())));
    }

    // Si le détail MongoDB n'existe pas encore, la fiche est quand même renvoyée,
    // avec un contenu vide : elle existe, son détail n'est simplement pas encore rempli.
    private Map<String, Object> findData(String gameSlug, String categorySlug, String slug) {
        return entryDetailRepository
                .findByGameAndCategoryAndSlug(gameSlug, categorySlug, slug)
                .map(EntryDetail::getData)
                .orElse(Map.of());
    }

    // Vérifie le jeu puis la catégorie, pour renvoyer un message 404 qui dit précisément ce qui manque
    private Category findCategory(String gameSlug, String categorySlug) {
        if (!gameRepository.existsBySlug(gameSlug)) {
            throw new NotFoundException("Game '" + gameSlug + "' not found");
        }
        return categoryRepository.findByGameSlugAndSlug(gameSlug, categorySlug)
                .orElseThrow(() -> new NotFoundException(
                        "Category '" + categorySlug + "' not found in game '" + gameSlug + "'"));
    }
}
