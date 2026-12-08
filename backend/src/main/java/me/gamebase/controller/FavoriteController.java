package me.gamebase.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import me.gamebase.dto.FavoriteDto;
import me.gamebase.dto.FavoriteStatusDto;
import me.gamebase.service.FavoriteService;

// Favoris de l'utilisateur connecté (pris dans le token : on ne touche qu'à ses propres favoris).
@RestController
@RequestMapping("/api/me/favorites")
public class FavoriteController {

    private final FavoriteService favoriteService;

    public FavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    @GetMapping
    public List<FavoriteDto> getFavorites(@AuthenticationPrincipal Jwt jwt) {
        return favoriteService.getFavorites(CurrentUser.id(jwt));
    }

    // À part de la fiche, pour que GET /api/games/... reste public et identique pour tous
    @GetMapping("/{game}/{category}/{slug}")
    public FavoriteStatusDto isFavorite(@AuthenticationPrincipal Jwt jwt,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String slug) {
        return new FavoriteStatusDto(favoriteService.isFavorite(CurrentUser.id(jwt), game, category, slug));
    }

    // PUT : envoyé deux fois, il ne crée pas deux favoris
    @PutMapping("/{game}/{category}/{slug}")
    public ResponseEntity<Void> addFavorite(@AuthenticationPrincipal Jwt jwt,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String slug) {
        favoriteService.addFavorite(CurrentUser.id(jwt), game, category, slug);
        return ResponseEntity.noContent().build();
    }

    // 204 même si ce n'était pas un favori
    @DeleteMapping("/{game}/{category}/{slug}")
    public ResponseEntity<Void> removeFavorite(@AuthenticationPrincipal Jwt jwt,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String slug) {
        favoriteService.removeFavorite(CurrentUser.id(jwt), game, category, slug);
        return ResponseEntity.noContent().build();
    }
}
