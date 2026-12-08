package me.gamebase.dto;

public record ChangePasswordRequest(
        // pas de longueur minimale, seulement la limite de BCrypt
        @ValidPassword(minLength = 1)
        String currentPassword,

        // mêmes règles qu'à l'inscription
        @ValidPassword
        String newPassword) {

    // jamais de mot de passe dans les logs
    @Override
    public String toString() {
        return "ChangePasswordRequest[]";
    }
}
