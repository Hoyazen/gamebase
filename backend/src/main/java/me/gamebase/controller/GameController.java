package me.gamebase.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import me.gamebase.dto.GameDetailDto;
import me.gamebase.dto.GameDto;
import me.gamebase.service.GameService;

// Reçoit les requêtes HTTP sur les jeux. Aucune logique ici : on appelle le service et on renvoie le DTO.
// @RestController : la classe répond à des requêtes HTTP et ce qu'elle renvoie est converti en JSON.
// @RequestMapping : préfixe commun à toutes les routes de la classe.
@RestController
@RequestMapping("/api/games")
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    // GET /api/games -> 200 avec la liste des jeux (liste vide s'il n'y en a aucun)
    @GetMapping
    public List<GameDto> getAllGames() {
        return gameService.getAllGames();
    }

    // GET /api/games/silver-palace -> 200 avec le jeu et ses catégories, 404 s'il n'existe pas
    @GetMapping("/{game}")
    public GameDetailDto getGame(
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game) {
        return gameService.getGame(game);
    }
}
