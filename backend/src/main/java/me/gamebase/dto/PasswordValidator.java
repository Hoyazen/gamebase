package me.gamebase.dto;

import java.nio.charset.StandardCharsets;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

// Vérifie un champ annoté @ValidPassword.
public class PasswordValidator implements ConstraintValidator<ValidPassword, String> {

    // Limite de BCrypt, en octets
    static final int MAX_BYTES = 72;

    private int minLength;

    @Override
    public void initialize(ValidPassword annotation) {
        this.minLength = annotation.minLength();
    }

    @Override
    public boolean isValid(String password, ConstraintValidatorContext context) {
        // Champ absent : refusé avec le même message que "trop court"
        if (password == null) {
            return fail(context, "must be at least " + minLength + " characters");
        }
        // codePointCount compte les vrais caractères : "é" = 1, un emoji = 1
        // (String.length() compterait un emoji pour 2)
        if (password.codePointCount(0, password.length()) < minLength) {
            return fail(context, "must be at least " + minLength + " characters");
        }
        // Taille en octets UTF-8 : une lettre sans accent = 1 octet, "é" = 2, un emoji = 4
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
            return fail(context, "must not exceed " + MAX_BYTES
                    + " bytes (accented letters and emojis count for more than one)");
        }
        return true;
    }

    // Remplace le message par défaut par un message précis. Le mot de passe lui-même n'est jamais
    // mis dans le message, pour qu'il ne se retrouve ni dans la réponse ni dans les logs.
    private static boolean fail(ConstraintValidatorContext context, String message) {
        context.disableDefaultConstraintViolation();
        context.buildConstraintViolationWithTemplate(message).addConstraintViolation();
        return false;
    }
}
