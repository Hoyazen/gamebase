package me.gamebase.dto;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

// 12 caractères minimum (CNIL), 72 octets maximum (BCrypt).
// @Size ne suffit pas : il compte un emoji pour 2 et ignore les octets.
@Constraint(validatedBy = PasswordValidator.class)
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidPassword {

    // 1 à la connexion, pour ne pas bloquer un ancien compte si la règle change
    int minLength() default 12;

    String message() default "invalid password";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
