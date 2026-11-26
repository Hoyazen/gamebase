package me.gamebase.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;

import javax.crypto.SecretKey;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.test.util.ReflectionTestUtils;

import me.gamebase.config.JwtConfig;
import me.gamebase.model.User;

// Test de la création des tokens, avec le vrai encodeur Nimbus et une clé de test (sans Spring).
class JwtServiceTest {

    private JwtService jwtService;
    private JwtDecoder decoder;
    private final Instant now = Instant.parse("2026-11-26T10:00:00Z");

    @BeforeEach
    void setUp() {
        JwtConfig config = new JwtConfig();
        // Clé de test de 32 octets, en base64 (comme JWT_SECRET)
        String secret = Base64.getEncoder().encodeToString(new byte[32]);
        SecretKey key = config.jwtSecretKey(secret);
        jwtService = new JwtService(config.jwtEncoder(key), Clock.fixed(now, ZoneOffset.UTC), Duration.ofDays(7));
        // Décodeur sans vérification de la date : le token est créé avec une horloge fixe, dans le passé
        NimbusJwtDecoder nimbusDecoder = NimbusJwtDecoder.withSecretKey(key).build();
        nimbusDecoder.setJwtValidator(jwt -> OAuth2TokenValidatorResult.success());
        decoder = nimbusDecoder;
    }

    private static User user() {
        User user = new User("ashley@example.com", "hash", "ashley");
        // L'id est normalement donné par la base
        ReflectionTestUtils.setField(user, "id", 42L);
        return user;
    }

    @Test
    void neContientQueLIdLeRoleLaVersionEtLesDates() {
        Jwt jwt = decoder.decode(jwtService.createToken(user()));

        assertThat(jwt.getClaims()).containsOnlyKeys("sub", "role", "ver", "iat", "exp");
        assertThat(jwt.getSubject()).isEqualTo("42");
        assertThat(jwt.getClaimAsString("role")).isEqualTo("USER");
        assertThat(((Number) jwt.getClaim("ver")).longValue()).isZero();
        assertThat(jwt.getIssuedAt()).isEqualTo(now);
        assertThat(jwt.getExpiresAt()).isEqualTo(now.plus(Duration.ofDays(7)));
    }

    @Test
    void neContientPasLEmail() {
        String token = jwtService.createToken(user());
        // Le contenu d'un JWT se lit en base64 sans la clé : on vérifie le texte brut
        String payload = new String(Base64.getUrlDecoder().decode(token.split("\\.")[1]));
        assertThat(payload).doesNotContain("ashley@example.com").doesNotContain("hash");
    }

    @Test
    void estSigneEnHs256() {
        Jwt jwt = decoder.decode(jwtService.createToken(user()));
        assertThat(jwt.getHeaders()).containsEntry("alg", "HS256");
    }
}
