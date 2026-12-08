package me.gamebase.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        // pas d'espace ni de caractère invisible, pour ne pas imiter un autre pseudo
        @NotBlank
        @Pattern(regexp = "^[A-Za-z0-9_-]{3,30}$",
                message = "must be 3 to 30 characters: letters, digits, hyphens and underscores")
        String username,

        @NotBlank @Email @Size(max = 255)
        String email,

        @ValidPassword
        String password,

        // vérifiée aussi côté serveur
        @AssertTrue(message = "you must accept the Terms and Privacy Policy")
        boolean acceptTerms) {

    // le toString() d'un record afficherait le mot de passe
    @Override
    public String toString() {
        return "RegisterRequest[username=" + username + ", email=" + email + "]";
    }
}
