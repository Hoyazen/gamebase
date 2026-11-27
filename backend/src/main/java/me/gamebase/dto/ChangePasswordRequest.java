package me.gamebase.dto;

// Corps de PUT /api/me/password.
public record ChangePasswordRequest(
        // Le mot de passe actuel : pas de règle de longueur (comme à la connexion), seulement la limite
        // des 72 octets de BCrypt
        @ValidPassword(minLength = 1)
        String currentPassword,

        // Le nouveau mot de passe : même règle qu'à l'inscription (12 caractères, 72 octets)
        @ValidPassword
        String newPassword) {

    // Jamais de mot de passe dans un log
    @Override
    public String toString() {
        return "ChangePasswordRequest[]";
    }
}
