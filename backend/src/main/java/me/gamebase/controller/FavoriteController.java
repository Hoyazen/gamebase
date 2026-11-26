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

// Favoris de l'utilisateur connecté. Routes sous /api/me : réservées aux connectés (SecurityConfig),
// PUT et DELETE demandent aussi le token CSRF.
// Il n'existe pas de route /api/users/{id}/favorites : l'utilisateur vient du token (CurrentUser),
// on ne peut donc agir que sur ses propres favoris.
@RestController
@RequestMapping("/api/me/favorites")
public class FavoriteController {

    private final FavoriteService favoriteService;

    public FavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    // GET /api/me/favorites -> 200 avec la liste (vide s'il n'y en a pas)
    @GetMapping
    public List<FavoriteDto> getFavorites(@AuthenticationPrincipal Jwt jwt) {
        return favoriteService.getFavorites(CurrentUser.id(jwt));
    }

    // GET /api/me/favorites/silver-palace/weapons/bloodbath -> { "favorite": true }, 404 si la fiche n'existe pas.
    // Demandé à part (et pas dans la fiche) : GET /api/games/... reste public et identique pour tout le monde.
    @GetMapping("/{game}/{category}/{slug}")
    public FavoriteStatusDto isFavorite(@AuthenticationPrincipal Jwt jwt,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String slug) {
        return new FavoriteStatusDto(favoriteService.isFavorite(CurrentUser.id(jwt), game, category, slug));
    }

    // PUT /api/me/favorites/silver-palace/weapons/bloodbath -> 204. PUT plutôt que POST :
    // la ressource a une adresse fixe, et l'envoyer deux fois ne crée pas deux favoris.
    @PutMapping("/{game}/{category}/{slug}")
    public ResponseEntity<Void> addFavorite(@AuthenticationPrincipal Jwt jwt,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String slug) {
        favoriteService.addFavorite(CurrentUser.id(jwt), game, category, slug);
        return ResponseEntity.noContent().build();
    }

    // DELETE /api/me/favorites/silver-palace/weapons/bloodbath -> 204, même si ce n'était pas un favori
    @DeleteMapping("/{game}/{category}/{slug}")
    public ResponseEntity<Void> removeFavorite(@AuthenticationPrincipal Jwt jwt,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String slug) {
        favoriteService.removeFavorite(CurrentUser.id(jwt), game, category, slug);
        return ResponseEntity.noContent().build();
    }
}
