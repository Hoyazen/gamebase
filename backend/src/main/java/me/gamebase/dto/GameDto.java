package me.gamebase.dto;

import me.gamebase.model.Game;

// Un jeu dans la liste de l'accueil.
public record GameDto(String slug, String name, String logo, String banner,
                      // null s'il n'y en a pas
                      String tagline,
                      // carte sans lien
                      boolean comingSoon) {

    public static GameDto from(Game game) {
        return new GameDto(game.getSlug(), game.getName(), game.getLogo(), game.getBanner(),
                game.getTagline(), game.isComingSoon());
    }
}
