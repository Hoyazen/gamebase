package me.gamebase.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import me.gamebase.dto.EntryDetailDto;
import me.gamebase.dto.EntrySummaryDto;
import me.gamebase.service.EntryService;

// Reçoit les requêtes HTTP sur les fiches d'un jeu.
@RestController
@RequestMapping("/api/games")
public class EntryController {

    private final EntryService entryService;

    public EntryController(EntryService entryService) {
        this.entryService = entryService;
    }

    // GET /api/games/silver-palace/weapons -> 200 avec les fiches de la catégorie
    // @PathVariable récupère un morceau de l'URL. @Pattern et @Size valident ce morceau
    // avant d'appeler le service : une valeur invalide renvoie une erreur 400 (voir SlugRules).
    @GetMapping("/{game}/{category}")
    public List<EntrySummaryDto> getEntries(
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category) {
        return entryService.getEntries(game, category);
    }

    // GET /api/games/silver-palace/weapons/bloodbath -> 200 avec la fiche complète
    @GetMapping("/{game}/{category}/{slug}")
    public EntryDetailDto getEntry(
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String slug) {
        return entryService.getEntry(game, category, slug);
    }
}
