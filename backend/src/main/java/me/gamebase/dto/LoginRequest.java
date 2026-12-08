package me.gamebase.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Email @Size(max = 255)
        String email,

        // pas de longueur minimale, seulement la limite de BCrypt
        @ValidPassword(minLength = 1)
        String password) {

    // jamais de mot de passe dans les logs
    @Override
    public String toString() {
        return "LoginRequest[email=" + email + "]";
    }
}
