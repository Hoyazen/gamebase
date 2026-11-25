package me.gamebase.dto;

import me.gamebase.model.Category;

// Une catégorie d'un jeu : tuiles de la page jeu, textes et réglages d'affichage de sa page de liste.
// description, image, intro et itemName peuvent être null.
// cardStyle ('card', 'contain' ou 'tile') et hasDetails ne sont jamais null : la base a des valeurs par défaut.
// La position n'est pas envoyée : la liste arrive déjà dans le bon ordre.
public record CategoryDto(String slug, String name, String description, String image,
                          String intro, String itemName, String cardStyle, boolean hasDetails) {

    public static CategoryDto from(Category category) {
        return new CategoryDto(category.getSlug(), category.getName(), category.getDescription(),
                category.getImage(), category.getIntro(), category.getItemName(),
                category.getCardStyle(), category.isHasDetails());
    }
}
