package me.gamebase.dto;

import java.time.Instant;
import java.util.Map;

import me.gamebase.model.Entry;

// Une fiche complète : PostgreSQL + data (MongoDB). updatedAt est null si l'admin n'y a jamais touché.
public record EntryDetailDto(
        String game,
        String category,
        String slug,
        String name,
        Short rarity,
        String image,
        Map<String, Object> data,
        Instant updatedAt) {

    // game et category viennent de l'URL : inutile de recharger le jeu et la catégorie
    public static EntryDetailDto from(Entry entry, String game, String category, Map<String, Object> data) {
        return new EntryDetailDto(game, category, entry.getSlug(), entry.getName(),
                entry.getRarity(), entry.getImage(), data, entry.getUpdatedAt());
    }
}
