package me.gamebase.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Corps de POST /api/auth/login.
public record LoginRequest(
        @NotBlank @Email @Size(max = 255)
        String email,

        // minLength = 1 : pas de règle de longueur à la connexion (seulement à l'inscription),
        // mais la limite des 72 octets de BCrypt s'applique
        @ValidPassword(minLength = 1)
        String password) {

    // Jamais le mot de passe dans un log
    @Override
    public String toString() {
        return "LoginRequest[email=" + email + "]";
    }
}
