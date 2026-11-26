package me.gamebase.dto;

import me.gamebase.model.Category;
import me.gamebase.model.Entry;
import me.gamebase.model.Favorite;

// Un favori dans la liste "My favorites" (GET /api/me/favorites) : de quoi afficher une carte
// et la ranger sous son jeu et sa catégorie.
// hasDetails : la catégorie a des fiches détaillées (sinon la carte n'est pas un lien, comme les catalysts).
public record FavoriteDto(String game, String gameName, String category, String categoryName, boolean hasDetails,
                          String slug, String name, String shortName, Short rarity, String image) {

    public static FavoriteDto from(Favorite favorite) {
        Entry entry = favorite.getEntry();
        Category category = entry.getCategory();
        return new FavoriteDto(category.getGame().getSlug(), category.getGame().getName(),
                category.getSlug(), category.getName(), category.isHasDetails(),
                entry.getSlug(), entry.getName(), entry.getShortName(), entry.getRarity(), entry.getImage());
    }
}
