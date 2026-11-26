package me.gamebase.config;

import java.time.Duration;
import java.util.Arrays;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;

// Le cookie qui contient le token de connexion : création, suppression et lecture.
// Écrit à un seul endroit pour que ses attributs de sécurité soient toujours les mêmes.
@Component
public class AuthCookies {

    public static final String ACCESS_TOKEN = "access_token";

    private final boolean secure;
    private final Duration validity;

    public AuthCookies(@Value("${gamebase.auth.cookie-secure}") boolean secure,
            @Value("${gamebase.jwt.validity}") Duration validity) {
        this.secure = secure;
        this.validity = validity;
    }

    // Cookie posé à la connexion
    public ResponseCookie create(String token) {
        return builder(token).maxAge(validity).build();
    }

    // Cookie qui remplace l'ancien et expire tout de suite (Max-Age=0) : le navigateur le supprime
    public ResponseCookie clear() {
        return builder("").maxAge(0).build();
    }

    // Valeur du cookie dans une requête, s'il y en a un
    public static Optional<String> read(HttpServletRequest request) {
        if (request.getCookies() == null) {
            return Optional.empty();
        }
        return Arrays.stream(request.getCookies())
                .filter(cookie -> ACCESS_TOKEN.equals(cookie.getName()))
                .map(Cookie::getValue)
                .filter(value -> !value.isBlank())
                .findFirst();
    }

    private ResponseCookie.ResponseCookieBuilder builder(String value) {
        return ResponseCookie.from(ACCESS_TOKEN, value)
                // HttpOnly : illisible en JavaScript. Une faille XSS ne pourrait pas voler le token.
                .httpOnly(true)
                // Secure : envoyé seulement en HTTPS (true en production, false en profil dev)
                .secure(secure)
                // Strict : jamais envoyé par une requête venant d'un autre site (protection CSRF de plus)
                .sameSite("Strict")
                // Envoyé pour toutes les adresses du site
                .path("/");
    }
}
