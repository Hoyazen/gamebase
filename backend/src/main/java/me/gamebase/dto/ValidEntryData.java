package me.gamebase.dto;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

// Règle de validation du champ "data" d'une fiche (le document MongoDB), vérifiée côté serveur.
// Sa forme change selon le jeu et la catégorie : on ne vérifie donc pas les champs un par un,
// mais des règles valables pour toutes les fiches (taille, profondeur, noms des clés, images).
// La vérification est écrite dans EntryDataValidator.
@Constraint(validatedBy = EntryDataValidator.class)
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidEntryData {

    String message() default "invalid data";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
