package me.gamebase.dto;

import me.gamebase.model.Game;

// Ce que l'API renvoie pour un jeu.
// Un record est une classe en une ligne : champs, constructeur et getters sont générés
// automatiquement, et les valeurs ne peuvent plus être modifiées (parfait pour des données envoyées).
// L'id technique n'est pas envoyé : le front utilise le slug.
public record GameDto(String slug, String name, String logo, String banner) {

    // Convertit l'entité (base de données) en DTO (réponse de l'API)
    public static GameDto from(Game game) {
        return new GameDto(game.getSlug(), game.getName(), game.getLogo(), game.getBanner());
    }
}
