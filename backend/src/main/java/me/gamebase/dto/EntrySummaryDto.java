package me.gamebase.dto;

import me.gamebase.model.Entry;

// Une fiche dans une liste (GET /api/games/{game}/{category}) : juste de quoi afficher une carte.
// shortName, rarity et image peuvent être null (pas de nom court, catalysts sans rareté, image pas encore ajoutée).
public record EntrySummaryDto(String slug, String name, String shortName, Short rarity, String image) {

    public static EntrySummaryDto from(Entry entry) {
        return new EntrySummaryDto(entry.getSlug(), entry.getName(), entry.getShortName(),
                entry.getRarity(), entry.getImage());
    }
}
