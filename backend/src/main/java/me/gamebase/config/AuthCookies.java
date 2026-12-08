package me.gamebase.config;

import java.time.Duration;
import java.util.Arrays;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;

// Cookie du token de connexion, construit à un seul endroit pour garder les mêmes attributs.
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

    public ResponseCookie create(String token) {
        return builder(token).maxAge(validity).build();
    }

    // Max-Age=0 : le navigateur supprime le cookie
    public ResponseCookie clear() {
        return builder("").maxAge(0).build();
    }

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
                // illisible en JavaScript, donc à l'abri d'une faille XSS
                .httpOnly(true)
                // HTTPS seulement (false en dev)
                .secure(secure)
                // jamais envoyé depuis un autre site
                .sameSite("Strict")
                .path("/");
    }
}
