package me.gamebase.service;

import java.util.List;
import java.util.Map;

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

    // Les fiches d'une catégorie, triées par nom
    public List<EntrySummaryDto> getEntries(String gameSlug, String categorySlug) {
        Category category = findCategory(gameSlug, categorySlug);
        return entryRepository.findByCategoryIdOrderByNameAsc(category.getId()).stream()
                .map(EntrySummaryDto::from)
                .toList();
    }

    // Une fiche complète : données PostgreSQL + détail MongoDB
    public EntryDetailDto getEntry(String gameSlug, String categorySlug, String slug) {
        Category category = findCategory(gameSlug, categorySlug);

        Entry entry = entryRepository.findByCategoryIdAndSlug(category.getId(), slug)
                .orElseThrow(() -> new NotFoundException(
                        "Entry '" + slug + "' not found in category '" + categorySlug + "'"));

        // Si le détail MongoDB n'existe pas encore, la fiche est quand même renvoyée,
        // avec un contenu vide : elle existe, son détail n'est simplement pas encore rempli.
        Map<String, Object> data = entryDetailRepository
                .findByGameAndCategoryAndSlug(gameSlug, categorySlug, slug)
                .map(EntryDetail::getData)
                .orElse(Map.of());

        return EntryDetailDto.from(entry, gameSlug, categorySlug, data);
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
