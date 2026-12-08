package me.gamebase.dto;

import java.util.Map;

import me.gamebase.model.Entry;

// Une carte de tier list. category sert à construire le lien sans slug en dur dans le front.
public record TierEntryDto(String category, String slug, String name, String shortName, Short rarity,
                           String image, Map<String, Object> attributes) {

    // catégorie déjà chargée (EntityGraph)
    public static TierEntryDto from(Entry entry, Map<String, Object> attributes) {
        return new TierEntryDto(entry.getCategory().getSlug(), entry.getSlug(), entry.getName(),
                entry.getShortName(), entry.getRarity(), entry.getImage(), attributes);
    }
}
