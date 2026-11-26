package me.gamebase.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Corps de POST /api/auth/register. Chaque champ est validé (@Valid dans le controller)
// avant d'arriver au service : une valeur invalide donne une erreur 400 avec le nom du champ.
public record RegisterRequest(
        // Lettres, chiffres, tiret et tiret bas, de 3 à 30 caractères (VARCHAR(30) en base) :
        // pas d'espace ni de caractère invisible qui permettrait d'imiter le pseudo d'un autre
        @NotBlank
        @Pattern(regexp = "^[A-Za-z0-9_-]{3,30}$",
                message = "must be 3 to 30 characters: letters, digits, hyphens and underscores")
        String username,

        @NotBlank @Email @Size(max = 255)
        String email,

        @ValidPassword
        String password,

        // Case "I agree to the Terms and Privacy Policy" : vérifiée ici aussi, pas seulement dans le front
        @AssertTrue(message = "you must accept the Terms and Privacy Policy")
        boolean acceptTerms) {

    // toString() d'un record affiche tous les champs : on le remplace pour qu'un log
    // de cet objet n'écrive jamais le mot de passe
    @Override
    public String toString() {
        return "RegisterRequest[username=" + username + ", email=" + email + "]";
    }
}
