package me.gamebase.dto;

import java.util.List;

import me.gamebase.model.Game;

// Page d'un jeu : en-tête, catégories et dernier personnage.
public record GameDetailDto(String slug, String name, String description, String logo, String banner,
                            // null si pas d'avertissement
                            String notice,
                            List<CategoryDto> categories,
                            // null : le bloc est caché
                            EntryDetailDto latestCharacter,
                            // sinon pas de lien « Tier list »
                            boolean hasTierList) {

    public static GameDetailDto from(Game game, List<CategoryDto> categories, EntryDetailDto latestCharacter,
                                     boolean hasTierList) {
        return new GameDetailDto(game.getSlug(), game.getName(), game.getDescription(),
                game.getLogo(), game.getBanner(), game.getNotice(), categories, latestCharacter, hasTierList);
    }
}
