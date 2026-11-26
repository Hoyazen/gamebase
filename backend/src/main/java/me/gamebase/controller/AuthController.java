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

// Inscription, connexion, déconnexion. Routes publiques (SecurityConfig), mais les POST demandent
// quand même le token CSRF. Le controller gère le HTTP (cookie, adresse IP), le service les règles.
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    // Même réponse que l'email soit libre ou déjà utilisé (énumération des comptes, voir AuthService).
    // Le texte reste vrai dans les deux cas.
    static final String REGISTER_MESSAGE =
            "Thanks for signing up. You can now log in with your email and password.";

    private final AuthService authService;
    private final AuthCookies authCookies;

    public AuthController(AuthService authService, AuthCookies authCookies) {
        this.authService = authService;
        this.authCookies = authCookies;
    }

    // GET /api/auth/csrf -> 204, et le cookie XSRF-TOKEN est posé.
    // Spring Security ne crée le token qu'au moment où on le lit : getToken() le force,
    // pour que le front ait un token avant son premier POST.
    @GetMapping("/csrf")
    public ResponseEntity<Void> csrf(CsrfToken csrfToken) {
        csrfToken.getToken();
        return ResponseEntity.noContent().build();
    }

    // POST /api/auth/register -> 201, 400 si un champ est invalide, 409 si le pseudo est pris.
    // @Valid : les règles de RegisterRequest sont vérifiées avant d'appeler le service.
    // Pas de connexion automatique : la présence du cookie trahirait qu'un compte vient d'être créé.
    @PostMapping("/register")
    public ResponseEntity<MessageDto> register(@Valid @RequestBody RegisterRequest request) {
        authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(new MessageDto(REGISTER_MESSAGE));
    }

    // POST /api/auth/login -> 200 avec l'utilisateur et le cookie du token,
    // 401 si l'email ou le mot de passe est faux, 429 après trop d'échecs.
    // getRemoteAddr() : l'adresse de la connexion réseau, que le client ne peut pas choisir.
    // Jamais l'en-tête X-Forwarded-For, que n'importe qui peut écrire (à revoir derrière un proxy, étape 5).
    @PostMapping("/login")
    public ResponseEntity<UserDto> login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        AuthService.LoginResult result = authService.login(request, http.getRemoteAddr());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, authCookies.create(result.token()).toString())
                .body(result.user());
    }

    // POST /api/auth/logout -> 204, le cookie est supprimé
    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookies.clear().toString())
                .build();
    }
}
