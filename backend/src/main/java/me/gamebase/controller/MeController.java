package me.gamebase.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import me.gamebase.dto.UserDto;
import me.gamebase.service.AuthService;

// Routes de l'utilisateur connecté. Réservées aux connectés (SecurityConfig) :
// sans token valable, Spring Security répond 401 avant d'arriver ici.
@RestController
@RequestMapping("/api/me")
public class MeController {

    private final AuthService authService;

    public MeController(AuthService authService) {
        this.authService = authService;
    }

    // GET /api/me -> 200 avec l'utilisateur connecté.
    // L'id vient du token (déjà vérifié), jamais de l'URL : on ne peut lire que son propre compte.
    @GetMapping
    public UserDto me(@AuthenticationPrincipal Jwt jwt) {
        return authService.getCurrentUser(Long.parseLong(jwt.getSubject()));
    }
}
