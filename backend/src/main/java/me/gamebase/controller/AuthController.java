package me.gamebase.controller;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import me.gamebase.config.AuthCookies;
import me.gamebase.dto.LoginRequest;
import me.gamebase.dto.MessageDto;
import me.gamebase.dto.RegisterRequest;
import me.gamebase.dto.UserDto;
import me.gamebase.service.AuthService;

// Inscription, connexion, déconnexion. Routes publiques, mais les POST demandent le token CSRF.
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    // Même réponse que l'email soit libre ou non, pour ne pas révéler les comptes existants
    static final String REGISTER_MESSAGE =
            "Thanks for signing up. You can now log in with your email and password.";

    private final AuthService authService;
    private final AuthCookies authCookies;

    public AuthController(AuthService authService, AuthCookies authCookies) {
        this.authService = authService;
        this.authCookies = authCookies;
    }

    // Spring ne crée le token CSRF qu'à la lecture : getToken() force la pose du cookie
    @GetMapping("/csrf")
    public ResponseEntity<Void> csrf(CsrfToken csrfToken) {
        csrfToken.getToken();
        return ResponseEntity.noContent().build();
    }

    // Pas de connexion automatique : le cookie trahirait qu'un compte vient d'être créé
    @PostMapping("/register")
    public ResponseEntity<MessageDto> register(@Valid @RequestBody RegisterRequest request) {
        authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(new MessageDto(REGISTER_MESSAGE));
    }

    // getRemoteAddr() et pas X-Forwarded-For, que le client peut écrire
    @PostMapping("/login")
    public ResponseEntity<UserDto> login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        AuthService.LoginResult result = authService.login(request, http.getRemoteAddr());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, authCookies.create(result.token()).toString())
                .body(result.user());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookies.clear().toString())
                .build();
    }
}
