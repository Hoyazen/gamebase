package me.gamebase.dto;

import java.util.Map;

import me.gamebase.model.Entry;

// Une fiche dans un tier : les mêmes champs qu'une carte de liste (EntrySummaryDto),
// plus le slug de sa catégorie, pour que le front construise le lien vers la fiche
// (/silver-palace/characters/cinderella) sans écrire de nom de catégorie dans son code.
// attributes : comme dans les listes, par exemple images.card pour l'image des personnages.
public record TierEntryDto(String category, String slug, String name, String shortName, Short rarity,
                           String image, Map<String, Object> attributes) {

    // La catégorie est lue sur la fiche : elle a été chargée en même temps (voir TierListItemRepository)
    public static TierEntryDto from(Entry entry, Map<String, Object> attributes) {
        return new TierEntryDto(entry.getCategory().getSlug(), entry.getSlug(), entry.getName(),
                entry.getShortName(), entry.getRarity(), entry.getImage(), attributes);
    }
}
