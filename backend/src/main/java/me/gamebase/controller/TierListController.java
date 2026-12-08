package me.gamebase.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import me.gamebase.dto.TierListDto;
import me.gamebase.service.TierListService;

@RestController
@RequestMapping("/api/games")
public class TierListController {

    private final TierListService tierListService;

    public TierListController(TierListService tierListService) {
        this.tierListService = tierListService;
    }

    // Passe avant "/{game}/{category}" (route plus précise) : aucune catégorie ne peut s'appeler "tier-list"
    @GetMapping("/{game}/tier-list")
    public TierListDto getTierList(
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game) {
        return tierListService.getTierList(game);
    }
}
