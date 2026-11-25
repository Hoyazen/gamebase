package me.gamebase.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import me.gamebase.dto.TierListDto;
import me.gamebase.service.TierListService;

// Reçoit les requêtes HTTP sur la tier list d'un jeu.
@RestController
@RequestMapping("/api/games")
public class TierListController {

    private final TierListService tierListService;

    public TierListController(TierListService tierListService) {
        this.tierListService = tierListService;
    }

    // GET /api/games/silver-palace/tier-list -> 200 avec la tier list, 404 si le jeu n'en a pas.
    // "/{game}/tier-list" ressemble à la liste d'une catégorie ("/{game}/{category}", EntryController).
    // Spring choisit toujours la route la plus précise : un morceau écrit en toutes lettres ("tier-list")
    // passe avant une variable ("{category}"). Conséquence : aucune catégorie ne peut s'appeler "tier-list".
    @GetMapping("/{game}/tier-list")
    public TierListDto getTierList(
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game) {
        return tierListService.getTierList(game);
    }
}
