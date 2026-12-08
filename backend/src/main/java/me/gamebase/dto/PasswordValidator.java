package me.gamebase.dto;

import java.nio.charset.StandardCharsets;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class PasswordValidator implements ConstraintValidator<ValidPassword, String> {

    // limite de BCrypt, en octets
    static final int MAX_BYTES = 72;

    private int minLength;

    @Override
    public void initialize(ValidPassword annotation) {
        this.minLength = annotation.minLength();
    }

    @Override
    public boolean isValid(String password, ConstraintValidatorContext context) {
        // même message que "trop court"
        if (password == null) {
            return fail(context, "must be at least " + minLength + " characters");
        }
        // compte les vrais caractères (un emoji = 1)
        if (password.codePointCount(0, password.length()) < minLength) {
            return fail(context, "must be at least " + minLength + " characters");
        }
        // en octets UTF-8 ("é" = 2, emoji = 4)
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
            return fail(context, "must not exceed " + MAX_BYTES
                    + " bytes (accented letters and emojis count for more than one)");
        }
        return true;
    }

    // Le mot de passe n'apparaît jamais dans le message
    private static boolean fail(ConstraintValidatorContext context, String message) {
        context.disableDefaultConstraintViolation();
        context.buildConstraintViolationWithTemplate(message).addConstraintViolation();
        return false;
    }
}
