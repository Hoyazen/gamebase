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

// Lecture publique des jeux.
@RestController
@RequestMapping("/api/games")
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @GetMapping
    public List<GameDto> getAllGames() {
        return gameService.getAllGames();
    }

    // Le jeu avec ses catégories
    @GetMapping("/{game}")
    public GameDetailDto getGame(
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game) {
        return gameService.getGame(game);
    }
}
