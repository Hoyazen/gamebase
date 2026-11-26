package me.gamebase.controller;

import org.springframework.security.oauth2.jwt.Jwt;

// L'id de l'utilisateur connecté, lu dans son token (le "sub").
// Le token a déjà été vérifié par Spring Security (signature, expiration, token_version) :
// cette valeur est sûre. C'est la seule source de l'id dans les routes /api/me.
final class CurrentUser {

    static long id(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }

    // Classe d'outils : on ne crée jamais d'objet CurrentUser
    private CurrentUser() {
    }
}
