package me.gamebase.dto;

import java.util.List;

import me.gamebase.model.Game;

// Ce que l'API renvoie pour la page d'un jeu (GET /api/games/{game}) :
// le jeu (logo, bannière et description pour l'en-tête), ses catégories (section "Database")
// et le personnage le plus récent (bloc "Latest character").
// Séparé de GameDto, car la liste des jeux (GET /api/games) n'a pas besoin de tout ça.
public record GameDetailDto(String slug, String name, String description, String logo, String banner,
                            // Avertissement des fiches (encadré "Note"), null s'il n'y en a pas
                            String notice,
                            List<CategoryDto> categories,
                            // null si aucun personnage n'a de date de sortie : le front cache alors le bloc
                            EntryDetailDto latestCharacter,
                            // true si le jeu a au moins une tier list : le front n'affiche le lien
                            // « Tier list » que dans ce cas
                            boolean hasTierList) {

    public static GameDetailDto from(Game game, List<CategoryDto> categories, EntryDetailDto latestCharacter,
                                     boolean hasTierList) {
        return new GameDetailDto(game.getSlug(), game.getName(), game.getDescription(),
                game.getLogo(), game.getBanner(), game.getNotice(), categories, latestCharacter, hasTierList);
    }
}
