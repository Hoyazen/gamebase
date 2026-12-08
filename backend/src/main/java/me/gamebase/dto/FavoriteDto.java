package me.gamebase.dto;

import me.gamebase.model.Category;
import me.gamebase.model.Entry;
import me.gamebase.model.Favorite;

// hasDetails : sinon la carte n'est pas un lien (catalysts)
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
