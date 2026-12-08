package me.gamebase.dto;

import java.util.List;

import me.gamebase.model.Category;

// Une catégorie avec ses réglages d'affichage. cardStyle et hasDetails ne sont jamais null,
// filters est une liste vide s'il n'y en a pas.
public record CategoryDto(String slug, String name, String description, String image,
                          String intro, String itemName, String cardStyle, boolean hasDetails,
                          List<CategoryFilterDto> filters) {

    public static CategoryDto from(Category category, List<CategoryFilterDto> filters) {
        return new CategoryDto(category.getSlug(), category.getName(), category.getDescription(),
                category.getImage(), category.getIntro(), category.getItemName(),
                category.getCardStyle(), category.isHasDetails(), filters);
    }
}
