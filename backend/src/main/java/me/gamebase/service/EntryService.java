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

    // Les fiches d'une catégorie, triées par rareté (la plus haute d'abord) puis par nom,
    // chacune avec ses attributs venus de MongoDB.
    public List<EntrySummaryDto> getEntries(String gameSlug, String categorySlug) {
        Category category = findCategory(gameSlug, categorySlug);
        Map<String, Map<String, Object>> attributesBySlug = getListAttributes(gameSlug, categorySlug);

        return entryRepository.findByCategoryIdOrderByRarityDescNameAsc(category.getId()).stream()
                // getOrDefault : une fiche sans détail MongoDB reçoit des attributs vides
                .map(entry -> EntrySummaryDto.from(entry, attributesBySlug.getOrDefault(entry.getSlug(), Map.of())))
                .toList();
    }

    // Les attributs de liste (voir listAttributes) de toutes les fiches d'une catégorie, rangés par slug.
    // Une seule requête MongoDB pour toute la catégorie, plutôt qu'une par fiche :
    // 38 armes = 1 requête au lieu de 38. Le rangement par slug permet ensuite de retrouver
    // ceux de chaque fiche sans reparcourir la liste.
    // Publique : la tier list s'en sert aussi pour ses cartes (TierListService).
    public Map<String, Map<String, Object>> getListAttributes(String gameSlug, String categorySlug) {
        Map<String, Map<String, Object>> attributesBySlug = new HashMap<>();
        for (EntryDetail detail : entryDetailRepository.findByGameAndCategory(gameSlug, categorySlug)) {
            attributesBySlug.put(detail.getSlug(), listAttributes(detail.getData()));
        }
        return attributesBySlug;
    }

    // Les attributs d'une fiche dans une liste : les valeurs du premier niveau de data qui sont
    // - simples (texte, nombre, booléen), par exemple "identity" pour une arme, "element" et "role" pour un personnage ;
    // - ou des objets plats, dont toutes les valeurs sont simples : un texte traduit "summary" { "en": "…" },
    //   ou les images d'un personnage "images" { "card": "…", "full": "…" }.
    // Les listes et les objets qui contiennent d'autres objets ou des listes (stats, effet d'arme,
    // compétences) sont réservés à la fiche complète : la réponse de la liste reste légère,
    // sans liste de champs à écrire pour chaque catégorie.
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

    // Un objet plat : un objet (Map) dont toutes les valeurs sont simples.
    // allMatch renvoie true pour un objet vide : un {} est donc gardé, ce qui ne gêne pas.
    private static boolean isFlatObject(Object value) {
        return value instanceof Map<?, ?> map && map.values().stream().allMatch(EntryService::isSimple);
    }

    // Une fiche complète : données PostgreSQL + détail MongoDB
    public EntryDetailDto getEntry(String gameSlug, String categorySlug, String slug) {
        Entry entry = findEntry(gameSlug, categorySlug, slug);
        return EntryDetailDto.from(entry, gameSlug, categorySlug, findData(gameSlug, categorySlug, slug));
    }

    // La fiche PostgreSQL désignée par ses trois slugs, ou une erreur 404 qui dit ce qui manque
    // (jeu, catégorie ou fiche). Publique : les favoris s'en servent aussi (FavoriteService).
    // Renvoie l'entité : elle reste entre services, elle ne sort jamais de l'API.
    public Entry findEntry(String gameSlug, String categorySlug, String slug) {
        Category category = findCategory(gameSlug, categorySlug);
        return entryRepository.findByCategoryIdAndSlug(category.getId(), slug)
                .orElseThrow(() -> new NotFoundException(
                        "Entry '" + slug + "' not found in category '" + categorySlug + "'"));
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

    // Vérifie le jeu puis la catégorie, pour renvoyer un message 404 qui dit précisément ce qui manque.
    // Publique : l'admin s'en sert pour créer une fiche dans une catégorie (AdminEntryService).
    public Category findCategory(String gameSlug, String categorySlug) {
        if (!gameRepository.existsBySlug(gameSlug)) {
            throw new NotFoundException("Game '" + gameSlug + "' not found");
        }
        return categoryRepository.findByGameSlugAndSlug(gameSlug, categorySlug)
                .orElseThrow(() -> new NotFoundException(
                        "Category '" + categorySlug + "' not found in game '" + gameSlug + "'"));
    }
}
