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

// Compte de l'utilisateur connecté. L'id vient du token, jamais de l'URL.
@RestController
@RequestMapping("/api/me")
public class MeController {

    private final AuthService authService;
    private final AuthCookies authCookies;

    public MeController(AuthService authService, AuthCookies authCookies) {
        this.authService = authService;
        this.authCookies = authCookies;
    }

    @GetMapping
    public UserDto me(@AuthenticationPrincipal Jwt jwt) {
        return authService.getCurrentUser(CurrentUser.id(jwt));
    }

    // Nouveau cookie : cet appareil reste connecté, les autres sont déconnectés
    @PutMapping("/password")
    public ResponseEntity<Void> changePassword(@AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChangePasswordRequest request, HttpServletRequest http) {
        String token = authService.changePassword(CurrentUser.id(jwt), request, http.getRemoteAddr());
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookies.create(token).toString())
                .build();
    }

    // Mot de passe dans le corps : dans l'URL, il finirait dans les logs
    @DeleteMapping
    public ResponseEntity<Void> deleteAccount(@AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody DeleteAccountRequest request, HttpServletRequest http) {
        authService.deleteAccount(CurrentUser.id(jwt), request, http.getRemoteAddr());
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookies.clear().toString())
                .build();
    }
}
