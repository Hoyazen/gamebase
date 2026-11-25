package me.gamebase.dto;

import me.gamebase.model.Entry;

// Une fiche dans une liste (GET /api/games/{game}/{category}) : juste de quoi afficher une carte.
// rarity et image peuvent être null (catalysts sans rareté, image pas encore ajoutée).
public record EntrySummaryDto(String slug, String name, Short rarity, String image) {

    public static EntrySummaryDto from(Entry entry) {
        return new EntrySummaryDto(entry.getSlug(), entry.getName(), entry.getRarity(), entry.getImage());
    }
}
