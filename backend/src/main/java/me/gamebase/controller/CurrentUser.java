package me.gamebase.controller;

import org.springframework.security.oauth2.jwt.Jwt;

// Id de l'utilisateur connecté, lu dans le token déjà vérifié par Spring Security.
final class CurrentUser {

    static long id(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }

    private CurrentUser() {
    }
}
