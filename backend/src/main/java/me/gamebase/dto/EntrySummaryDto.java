package me.gamebase.dto;

import java.util.Map;

import me.gamebase.model.Entry;

// Une fiche dans une liste (GET /api/games/{game}/{category}) : juste de quoi afficher une carte.
// shortName, rarity et image peuvent être null (pas de nom court, catalysts sans rareté, image pas encore ajoutée).
// attributes : quelques valeurs du détail MongoDB, pour les filtres et les blocs "Related"
// ({ "identity": "saviour" } pour une arme). Map vide si la fiche n'a pas de détail.
public record EntrySummaryDto(String slug, String name, String shortName, Short rarity, String image,
                              Map<String, Object> attributes) {

    public static EntrySummaryDto from(Entry entry, Map<String, Object> attributes) {
        return new EntrySummaryDto(entry.getSlug(), entry.getName(), entry.getShortName(),
                entry.getRarity(), entry.getImage(), attributes);
    }
}
