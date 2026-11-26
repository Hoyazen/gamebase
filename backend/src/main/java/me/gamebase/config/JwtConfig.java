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

// La clé, l'encodeur et le décodeur des JWT (support JWT de Spring Security, avec Nimbus).
@Configuration
public class JwtConfig {

    // HS256 demande une clé d'au moins 256 bits = 32 octets
    static final int MIN_KEY_BYTES = 32;

    // La clé est lue dans le .env (JWT_SECRET), jamais écrite dans le code.
    // Si elle manque, est mal écrite ou trop courte, l'application refuse de démarrer :
    // mieux vaut une erreur claire au démarrage qu'une signature faible en production.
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

    // Signe les tokens créés par JwtService
    @Bean
    public JwtEncoder jwtEncoder(SecretKey key) {
        return NimbusJwtEncoder.withSecretKey(key).algorithm(MacAlgorithm.HS256).build();
    }

    // Vérifie les tokens reçus : signature, date d'expiration (exp) et algorithme.
    // macAlgorithm(HS256) IMPOSE l'algorithme : un token dont l'en-tête annonce "none" (pas de signature)
    // ou un autre algorithme est refusé, même si son contenu a l'air correct.
    @Bean
    public JwtDecoder jwtDecoder(SecretKey key) {
        return NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
    }
}
