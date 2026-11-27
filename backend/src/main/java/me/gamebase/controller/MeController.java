package me.gamebase.controller;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import me.gamebase.config.AuthCookies;
import me.gamebase.dto.ChangePasswordRequest;
import me.gamebase.dto.DeleteAccountRequest;
import me.gamebase.dto.UserDto;
import me.gamebase.service.AuthService;

// Routes de l'utilisateur connecté. Réservées aux connectés (SecurityConfig) :
// sans token valable, Spring Security répond 401 avant d'arriver ici. PUT et DELETE demandent
// aussi le token CSRF.
// L'id vient toujours du token (CurrentUser), jamais de l'URL : on n'agit que sur son propre compte.
@RestController
@RequestMapping("/api/me")
public class MeController {

    private final AuthService authService;
    private final AuthCookies authCookies;

    public MeController(AuthService authService, AuthCookies authCookies) {
        this.authService = authService;
        this.authCookies = authCookies;
    }

    // GET /api/me -> 200 avec l'utilisateur connecté
    @GetMapping
    public UserDto me(@AuthenticationPrincipal Jwt jwt) {
        return authService.getCurrentUser(CurrentUser.id(jwt));
    }

    // PUT /api/me/password -> 204 avec un nouveau cookie ; 400 si un champ est invalide ou si le mot
    // de passe actuel est faux ; 429 après trop d'échecs.
    // Le nouveau cookie remplace l'ancien, dont la version est maintenant dépassée :
    // cet appareil reste connecté, les autres sont déconnectés.
    @PutMapping("/password")
    public ResponseEntity<Void> changePassword(@AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChangePasswordRequest request, HttpServletRequest http) {
        String token = authService.changePassword(CurrentUser.id(jwt), request, http.getRemoteAddr());
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookies.create(token).toString())
                .build();
    }

    // DELETE /api/me -> 204 et le cookie est supprimé ; 400 si le mot de passe est faux ; 429 après trop d'échecs.
    // Un DELETE avec un corps : le mot de passe ne doit pas passer dans l'URL, qui finit dans les logs
    // des serveurs et dans l'historique du navigateur.
    @DeleteMapping
    public ResponseEntity<Void> deleteAccount(@AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody DeleteAccountRequest request, HttpServletRequest http) {
        authService.deleteAccount(CurrentUser.id(jwt), request, http.getRemoteAddr());
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookies.clear().toString())
                .build();
    }
}
