package me.gamebase.dto;

import java.util.Map;

import me.gamebase.model.Entry;

// Une fiche complète (GET /api/games/{game}/{category}/{slug}) :
// les données communes de PostgreSQL + le contenu libre de MongoDB (data).
public record EntryDetailDto(
        String game,
        String category,
        String slug,
        String name,
        Short rarity,
        String image,
        Map<String, Object> data) {

    // game et category sont passés en paramètres (ils viennent de l'URL, déjà vérifiés par le service) :
    // ça évite de charger le jeu et la catégorie depuis la base juste pour lire leur slug.
    public static EntryDetailDto from(Entry entry, String game, String category, Map<String, Object> data) {
        return new EntryDetailDto(game, category, entry.getSlug(), entry.getName(),
                entry.getRarity(), entry.getImage(), data);
    }
}
