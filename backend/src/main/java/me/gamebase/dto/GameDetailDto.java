package me.gamebase.dto;

import java.util.List;

import me.gamebase.model.Game;

// Ce que l'API renvoie pour la page d'un jeu (GET /api/games/{game}) :
// le jeu (logo, bannière et description pour l'en-tête) et ses catégories (section "Database").
// Séparé de GameDto, car la liste des jeux (GET /api/games) n'a pas besoin des catégories.
public record GameDetailDto(String slug, String name, String description, String logo, String banner,
                            List<CategoryDto> categories) {

    public static GameDetailDto from(Game game, List<CategoryDto> categories) {
        return new GameDetailDto(game.getSlug(), game.getName(), game.getDescription(),
                game.getLogo(), game.getBanner(), categories);
    }
}
