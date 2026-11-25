package me.gamebase.dto;

import me.gamebase.model.Category;

// Une catégorie d'un jeu : tuiles de la page jeu et textes de sa page de liste.
// description, image, intro et itemName peuvent être null.
// La position n'est pas envoyée : la liste arrive déjà dans le bon ordre.
public record CategoryDto(String slug, String name, String description, String image,
                          String intro, String itemName) {

    public static CategoryDto from(Category category) {
        return new CategoryDto(category.getSlug(), category.getName(), category.getDescription(),
                category.getImage(), category.getIntro(), category.getItemName());
    }
}
