package me.gamebase.dto;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

// Règle de validation d'un mot de passe (Bean Validation), vérifiée côté serveur avant le service :
//   - au moins minLength caractères (12 par défaut, recommandation CNIL, voir plan-etape-3.md) ;
//   - au plus 72 octets en UTF-8 : BCrypt n'utilise que les 72 premiers octets, et Spring Security
//     refuse un mot de passe plus long.
// @Size ne suffit pas : il compte les "char" Java, où un emoji compte pour 2, et ne voit pas les octets.
// La vérification est écrite dans PasswordValidator.
@Constraint(validatedBy = PasswordValidator.class)
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidPassword {

    // Longueur minimale en caractères. La connexion utilise 1 : elle ne doit pas refuser un compte
    // existant si la règle d'inscription change un jour.
    int minLength() default 12;

    // Trois attributs obligatoires pour toute contrainte Bean Validation
    String message() default "invalid password";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
