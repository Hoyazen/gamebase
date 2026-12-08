package me.gamebase.dto;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

// Règles communes à toutes les fiches pour le champ data (voir EntryDataValidator).
@Constraint(validatedBy = EntryDataValidator.class)
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidEntryData {

    String message() default "invalid data";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
