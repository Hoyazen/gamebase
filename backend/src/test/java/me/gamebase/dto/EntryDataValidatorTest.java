package me.gamebase.dto;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigInteger;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;

// Test de la règle @ValidEntryData (et des autres règles d'EntryCreateRequest), sans Spring :
// le validateur Bean Validation directement, comme le fait Spring avec @Valid.
class EntryDataValidatorTest {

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

    private static EntryCreateRequest request(String slug, String image, Map<String, Object> data) {
        return new EntryCreateRequest(slug, "Bloodbath", null, (short) 5, image, null, data);
    }

    // Les messages d'erreur, par champ ("data: levelStats[1]: …")
    private static Set<String> errors(EntryCreateRequest request) {
        Set<ConstraintViolation<EntryCreateRequest>> violations = validator.validate(request);
        return violations.stream()
                .map(v -> v.getPropertyPath() + ": " + v.getMessage())
                .collect(Collectors.toSet());
    }

    private static Set<String> dataErrors(Map<String, Object> data) {
        return errors(request("bloodbath", null, data));
    }

    @Test
    void uneFicheRealisteEstAcceptee() {
        Map<String, Object> data = Map.of(
                "identity", "saviour",
                "images", Map.of("card", "/images/silver-palace/characters/cinderella_card.webp"),
                "stats", List.of(Map.of("stat", "ATK", "value", 48), Map.of("stat", "CRIT", "value", 0.5)),
                "effect", Map.of("name", Map.of("en", "The Bloodbath"), "active", true),
                "lore", new HashMap<>(Map.of("en", "…")));

        assertThat(dataErrors(data)).isEmpty();
        assertThat(dataErrors(Map.of())).isEmpty();
    }

    @Test
    void dataEstObligatoire() {
        // Message par défaut de @NotNull, traduit selon la langue de la machine : on vérifie le champ
        assertThat(errors(request("bloodbath", null, null))).singleElement().asString().startsWith("data: ");
    }

    // Injection NoSQL : "$where" est un opérateur MongoDB, "a.b" un chemin
    @Test
    void lesClesDollarEtPointSontRefusees() {
        String message = "keys must contain only letters, digits, '_' and '-' (max 64)";
        assertThat(dataErrors(Map.of("$where", "sleep(1000)"))).containsExactly("data: " + message);
        assertThat(dataErrors(Map.of("stats", Map.of("a.b", 1)))).containsExactly("data: stats: " + message);
        assertThat(dataErrors(Map.of("x".repeat(65), 1))).containsExactly("data: " + message);
    }

    // Une clé refusée n'est jamais recopiée dans le message : Bean Validation interprète { } et ${ }
    @Test
    void uneCleRefuseeNestJamaisDansLeMessage() {
        Set<String> found = dataErrors(Map.of("stats", Map.of("${1+1}{evil}", 1)));

        assertThat(found).hasSize(1);
        assertThat(found.iterator().next()).doesNotContain("evil").doesNotContain("$").doesNotContain("2");
    }

    @Test
    void leMessageDitOuEstLErreurDansUneListe() {
        Map<String, Object> data = Map.of("levelStats", List.of(Map.of("ok", 1), Map.of("bad key", 1)));

        assertThat(dataErrors(data)).containsExactly(
                "data: levelStats[1]: keys must contain only letters, digits, '_' and '-' (max 64)");
    }

    // Profondeur : data est le niveau 1. 10 niveaux acceptés, 11 refusés.
    private static Map<String, Object> nested(int levels) {
        Map<String, Object> data = new LinkedHashMap<>();
        Map<String, Object> current = data;
        for (int level = 2; level <= levels; level++) {
            Map<String, Object> child = new LinkedHashMap<>();
            current.put("level" + level, child);
            current = child;
        }
        return data;
    }

    @Test
    void profondeurMaximaleDe10Niveaux() {
        assertThat(dataErrors(nested(10))).isEmpty();
        assertThat(dataErrors(nested(11))).singleElement().asString()
                .endsWith("level11: is nested too deeply (max 10 levels)");
    }

    @Test
    void lesListesComptentDansLaProfondeur() {
        Object value = "x";
        for (int i = 0; i < 10; i++) {
            value = List.of(value);
        }
        // data (1) + 10 listes = 11 niveaux
        assertThat(dataErrors(Map.of("deep", value))).singleElement().asString()
                .contains("is nested too deeply");
    }

    // Taille : environ 100 000 caractères
    @Test
    void unDocumentTropGrandEstRefuse() {
        assertThat(dataErrors(Map.of("lore", "a".repeat(99_000)))).isEmpty();
        assertThat(dataErrors(Map.of("lore", "a".repeat(100_001))))
                .containsExactly("data: is too large (max about 100000 characters)");
        // La taille s'additionne sur tout le document, pas texte par texte
        assertThat(dataErrors(Map.of("a", "a".repeat(60_000), "b", "b".repeat(60_000))))
                .containsExactly("data: is too large (max about 100000 characters)");
    }

    @Test
    void lesImagesDoiventEtreDesCheminsDuSite() {
        String message = "must be a path like /images/<game>/<folder>/<name>.webp";
        assertThat(dataErrors(Map.of("images", Map.of("card", "https://evil.example/x.webp"))))
                .containsExactly("data: images.card: " + message);
        assertThat(dataErrors(Map.of("images", Map.of("full", "javascript:alert(1)"))))
                .containsExactly("data: images.full: " + message);
        assertThat(dataErrors(Map.of("images", Map.of("card", "/images/silver-palace/characters/x.svg"))))
                .containsExactly("data: images.card: " + message);
        assertThat(dataErrors(Map.of("images", Map.of("card", "/images/../../etc/passwd.webp"))))
                .containsExactly("data: images.card: " + message);
        // Un texte hors de "images" n'est pas un chemin : il est libre
        assertThat(dataErrors(Map.of("lore", Map.of("en", "https://example.com")))).isEmpty();
    }

    @Test
    void unNombreTropGrandEstRefuse() {
        assertThat(dataErrors(Map.of("atk", new BigInteger("123456789012345678901234567890"))))
                .containsExactly("data: atk: unsupported value (numbers must fit in 64 bits)");
        assertThat(dataErrors(Map.of("atk", Long.MAX_VALUE))).isEmpty();
    }

    @Test
    void lImageEtLeSlugDeLaFicheSontVerifies() {
        assertThat(errors(request("bloodbath", "https://evil.example/a.webp", Map.of())))
                .containsExactly("image: must be a path like /images/<game>/<folder>/<name>.webp");
        assertThat(errors(request("bloodbath", "/images/silver-palace/weapons/bloodbath.webp", Map.of()))).isEmpty();
        // Le tiret bas est réservé aux variantes des images (cinderella_card.webp)
        assertThat(errors(request("blood_bath", null, Map.of())))
                .containsExactly("slug: must contain only lowercase letters, digits and hyphens");
    }
}
