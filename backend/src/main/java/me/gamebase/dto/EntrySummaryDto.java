package me.gamebase.dto;

import java.time.Instant;
import java.util.Map;

import me.gamebase.model.Entry;

// Une fiche dans une liste. attributes : quelques valeurs Mongo pour les filtres ({} sans détail).
public record EntrySummaryDto(String slug, String name, String shortName, Short rarity, String image,
                              Map<String, Object> attributes, Instant updatedAt) {

    public static EntrySummaryDto from(Entry entry, Map<String, Object> attributes) {
        return new EntrySummaryDto(entry.getSlug(), entry.getName(), entry.getShortName(),
                entry.getRarity(), entry.getImage(), attributes, entry.getUpdatedAt());
    }
}
