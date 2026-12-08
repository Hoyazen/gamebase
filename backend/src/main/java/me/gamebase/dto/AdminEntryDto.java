package me.gamebase.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;

import me.gamebase.model.Entry;

// Fiche du formulaire admin, avec version pour le verrou optimiste.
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
