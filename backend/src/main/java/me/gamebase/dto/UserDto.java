package me.gamebase.dto;

import java.time.Instant;

import me.gamebase.model.User;

// L'utilisateur connecté, tel que l'API le renvoie (GET /api/me, réponse de la connexion).
// Seulement ces champs : ni l'id technique, ni le hash du mot de passe, ni token_version.
public record UserDto(String username, String email, String role, Instant createdAt) {

    public static UserDto from(User user) {
        return new UserDto(user.getUsername(), user.getEmail(), user.getRole().name(), user.getCreatedAt());
    }
}
