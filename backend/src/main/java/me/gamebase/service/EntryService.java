package me.gamebase.service;

import java.util.HashMap;
import java.util.LinkedHashMap;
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

// Lecture des fiches.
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

    // Triées par rareté décroissante puis par nom, avec leurs attributs Mongo
    public List<EntrySummaryDto> getEntries(String gameSlug, String categorySlug) {
        Category category = findCategory(gameSlug, categorySlug);
        Map<String, Map<String, Object>> attributesBySlug = getListAttributes(gameSlug, categorySlug);

        return entryRepository.findByCategoryIdOrderByRarityDescNameAsc(category.getId()).stream()
                // fiche sans détail Mongo : attributs vides
                .map(entry -> EntrySummaryDto.from(entry, attributesBySlug.getOrDefault(entry.getSlug(), Map.of())))
                .toList();
    }

    // Attributs de liste de toute une catégorie, par slug. Une seule requête Mongo au lieu d'une par fiche.
    public Map<String, Map<String, Object>> getListAttributes(String gameSlug, String categorySlug) {
        Map<String, Map<String, Object>> attributesBySlug = new HashMap<>();
        for (EntryDetail detail : entryDetailRepository.findByGameAndCategory(gameSlug, categorySlug)) {
            attributesBySlug.put(detail.getSlug(), listAttributes(detail.getData()));
        }
        return attributesBySlug;
    }

    // Garde les valeurs simples et les objets plats ({ "en": "…" }, images).
    // Les listes et objets imbriqués (stats, compétences) restent pour la fiche complète.
    private static Map<String, Object> listAttributes(Map<String, Object> data) {
        Map<String, Object> attributes = new LinkedHashMap<>();
        if (data == null) {
            return attributes;
        }
        for (Map.Entry<String, Object> field : data.entrySet()) {
            Object value = field.getValue();
            if (isSimple(value) || isFlatObject(value)) {
                attributes.put(field.getKey(), value);
            }
        }
        return attributes;
    }

    private static boolean isSimple(Object value) {
        return value instanceof String || value instanceof Number || value instanceof Boolean;
    }

    // Un {} vide est gardé aussi (allMatch renvoie true), ça ne gêne pas
    private static boolean isFlatObject(Object value) {
        return value instanceof Map<?, ?> map && map.values().stream().allMatch(EntryService::isSimple);
    }

    public EntryDetailDto getEntry(String gameSlug, String categorySlug, String slug) {
        Entry entry = findEntry(gameSlug, categorySlug, slug);
        return EntryDetailDto.from(entry, gameSlug, categorySlug, findData(gameSlug, categorySlug, slug));
    }

    // 404 qui dit ce qui manque. Renvoie l'entité, utilisée seulement entre services.
    public Entry findEntry(String gameSlug, String categorySlug, String slug) {
        Category category = findCategory(gameSlug, categorySlug);
        return entryRepository.findByCategoryIdAndSlug(category.getId(), slug)
                .orElseThrow(() -> new NotFoundException(
                        "Entry '" + slug + "' not found in category '" + categorySlug + "'"));
    }

    // Fiche la plus récente (date de sortie). Vide si aucune n'est datée : le bloc est caché.
    public Optional<EntryDetailDto> getLatestEntry(String gameSlug, String categorySlug) {
        return categoryRepository.findByGameSlugAndSlug(gameSlug, categorySlug)
                .flatMap(category -> entryRepository
                        .findFirstByCategoryIdAndReleaseDateIsNotNullOrderByReleaseDateDescIdDesc(category.getId()))
                .map(entry -> EntryDetailDto.from(entry, gameSlug, categorySlug,
                        findData(gameSlug, categorySlug, entry.getSlug())));
    }

    // Pas encore de détail Mongo : contenu vide plutôt qu'une erreur
    private Map<String, Object> findData(String gameSlug, String categorySlug, String slug) {
        return entryDetailRepository
                .findByGameAndCategoryAndSlug(gameSlug, categorySlug, slug)
                .map(EntryDetail::getData)
                .orElse(Map.of());
    }

    // Jeu puis catégorie, pour un message 404 précis
    public Category findCategory(String gameSlug, String categorySlug) {
        if (!gameRepository.existsBySlug(gameSlug)) {
            throw new NotFoundException("Game '" + gameSlug + "' not found");
        }
        return categoryRepository.findByGameSlugAndSlug(gameSlug, categorySlug)
                .orElseThrow(() -> new NotFoundException(
                        "Category '" + categorySlug + "' not found in game '" + gameSlug + "'"));
    }
}
