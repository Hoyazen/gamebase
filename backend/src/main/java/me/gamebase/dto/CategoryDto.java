package me.gamebase.dto;

import java.util.List;

import me.gamebase.model.Category;

// Une catégorie d'un jeu : tuiles de la page jeu, textes et réglages d'affichage de sa page de liste.
// description, image, intro et itemName peuvent être null.
// cardStyle ('card', 'contain', 'tile' ou 'portrait') et hasDetails ne sont jamais null : la base a des valeurs par défaut.
// filters : les filtres de la page de liste en plus de la rareté, liste vide s'il n'y en a pas (jamais null).
// La position n'est pas envoyée : la liste arrive déjà dans le bon ordre.
public record CategoryDto(String slug, String name, String description, String image,
                          String intro, String itemName, String cardStyle, boolean hasDetails,
                          List<CategoryFilterDto> filters) {

    public static CategoryDto from(Category category, List<CategoryFilterDto> filters) {
        return new CategoryDto(category.getSlug(), category.getName(), category.getDescription(),
                category.getImage(), category.getIntro(), category.getItemName(),
                category.getCardStyle(), category.isHasDetails(), filters);
    }
}
