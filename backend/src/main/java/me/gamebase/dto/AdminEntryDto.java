package me.gamebase.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;

import me.gamebase.model.Entry;

// Une fiche telle que le formulaire de l'admin la modifie (GET, POST et PUT /api/admin/...).
// Elle contient en plus du DTO public : shortName, releaseDate et version (pour le verrou optimiste).
public record AdminEntryDto(
        String game,
        String category,
        String slug,
        String name,
        String shortName,
        Short rarity,
        String image,
        LocalDate releaseDate,
        Instant updatedAt,
        int version,
        Map<String, Object> data) {

    public static AdminEntryDto from(Entry entry, String game, String category, Map<String, Object> data) {
        return new AdminEntryDto(game, category, entry.getSlug(), entry.getName(), entry.getShortName(),
                entry.getRarity(), entry.getImage(), entry.getReleaseDate(), entry.getUpdatedAt(),
                entry.getVersion(), data);
    }
}
