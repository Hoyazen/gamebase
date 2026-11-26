package me.gamebase.dto;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;

// Test de la règle @ValidPassword et des autres règles de RegisterRequest, sans Spring :
// on utilise directement le validateur Bean Validation, comme le fait Spring avec @Valid.
class PasswordValidatorTest {

    private static ValidatorFactory factory;
    private static Validator validator;

    @BeforeAll
    static void createValidator() {
        factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @AfterAll
    static void closeValidator() {
        factory.close();
    }

    // Erreurs sur le champ "password" seulement
    private static Set<String> passwordErrors(String password) {
        RegisterRequest request = new RegisterRequest("ashley", "ashley@example.com", password, true);
        Set<ConstraintViolation<RegisterRequest>> violations = validator.validate(request);
        return violations.stream()
                .filter(v -> v.getPropertyPath().toString().equals("password"))
                .map(ConstraintViolation::getMessage)
                .collect(Collectors.toSet());
    }

    @Test
    void refuseOnzeCaracteres() {
        assertThat(passwordErrors("abcdefghijk")).containsExactly("must be at least 12 characters");
    }

    @Test
    void accepteDouzeCaracteres() {
        assertThat(passwordErrors("abcdefghijkl")).isEmpty();
    }

    @Test
    void refuseUnMotDePasseAbsent() {
        assertThat(passwordErrors(null)).containsExactly("must be at least 12 characters");
    }

    @Test
    void compteUnEmojiPourUnSeulCaractere() {
        // 11 emojis = 11 caractères, mais 22 "char" Java (String.length()) : refusé quand même
        String elevenEmojis = "🎮".repeat(11);
        assertThat(elevenEmojis.length()).isEqualTo(22);
        assertThat(passwordErrors(elevenEmojis)).containsExactly("must be at least 12 characters");

        // 12 emojis = 12 caractères, 48 octets : accepté
        assertThat(passwordErrors("🎮".repeat(12))).isEmpty();
    }

    @Test
    void accepteSoixanteDouzeOctets() {
        assertThat(passwordErrors("a".repeat(72))).isEmpty();
        // 36 "é" = 36 caractères mais 72 octets : encore accepté
        String accents = "é".repeat(36);
        assertThat(accents.getBytes(StandardCharsets.UTF_8)).hasSize(72);
        assertThat(passwordErrors(accents)).isEmpty();
    }

    @Test
    void refuseAuDelaDeSoixanteDouzeOctets() {
        assertThat(passwordErrors("a".repeat(73))).hasSize(1);

        // 37 "é" = seulement 37 caractères, mais 74 octets : refusé
        assertThat(passwordErrors("é".repeat(37)))
                .containsExactly("must not exceed 72 bytes (accented letters and emojis count for more than one)");

        // 19 emojis = 19 caractères, mais 76 octets : refusé
        assertThat(passwordErrors("🎮".repeat(19))).hasSize(1);
        // 18 emojis = 72 octets : accepté
        assertThat(passwordErrors("🎮".repeat(18))).isEmpty();
    }

    @Test
    void laConnexionNaPasDeLongueurMinimaleMaisGardeLaLimiteDesOctets() {
        assertThat(validator.validate(new LoginRequest("ashley@example.com", "short"))).isEmpty();
        assertThat(validator.validate(new LoginRequest("ashley@example.com", "é".repeat(37)))).hasSize(1);
    }

    @Test
    void verifieLesAutresChampsDeLInscription() {
        RegisterRequest request = new RegisterRequest("a b", "not-an-email", "abcdefghijkl", false);
        Set<String> fields = validator.validate(request).stream()
                .map(v -> v.getPropertyPath().toString())
                .collect(Collectors.toSet());
        assertThat(fields).containsExactlyInAnyOrder("username", "email", "acceptTerms");
    }

    @Test
    void neMetJamaisLeMotDePasseDansToString() {
        RegisterRequest request = new RegisterRequest("ashley", "ashley@example.com", "my-secret-password", true);
        assertThat(request.toString()).doesNotContain("my-secret-password");
        assertThat(new LoginRequest("ashley@example.com", "my-secret-password").toString())
                .doesNotContain("my-secret-password");
    }
}
