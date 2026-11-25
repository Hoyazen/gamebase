package me.gamebase.dto;

import me.gamebase.model.Category;

// Une catégorie dans la page d'un jeu (tuiles de la section "Database" de la maquette).
// description et image peuvent être null : le front affiche alors une image par défaut.
// La position n'est pas envoyée : la liste arrive déjà dans le bon ordre.
public record CategoryDto(String slug, String name, String description, String image) {

    public static CategoryDto from(Category category) {
        return new CategoryDto(category.getSlug(), category.getName(),
                category.getDescription(), category.getImage());
    }
}
