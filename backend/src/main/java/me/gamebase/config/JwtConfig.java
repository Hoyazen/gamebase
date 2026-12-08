package me.gamebase.config;

import java.util.Base64;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

// Clé, encodeur et décodeur des JWT.
@Configuration
public class JwtConfig {

    // HS256 : 256 bits minimum
    static final int MIN_KEY_BYTES = 32;

    // Clé lue dans JWT_SECRET. Si elle est invalide, on refuse de démarrer plutôt que signer avec une clé faible.
    @Bean
    public SecretKey jwtSecretKey(@Value("${gamebase.jwt.secret}") String secret) {
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(secret.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException(
                    "JWT_SECRET doit être écrite en base64. Générer une clé avec : openssl rand -base64 32");
        }
        if (bytes.length < MIN_KEY_BYTES) {
            throw new IllegalStateException("JWT_SECRET est trop courte (" + bytes.length + " octets, "
                    + MIN_KEY_BYTES + " minimum). Générer une clé avec : openssl rand -base64 32");
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    public JwtEncoder jwtEncoder(SecretKey key) {
        return NimbusJwtEncoder.withSecretKey(key).algorithm(MacAlgorithm.HS256).build();
    }

    // Algorithme imposé : un token "alg: none" ou autre est refusé
    @Bean
    public JwtDecoder jwtDecoder(SecretKey key) {
        return NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
    }
}
