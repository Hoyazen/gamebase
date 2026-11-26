package me.gamebase.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import me.gamebase.model.User;

// Crée les JWT de connexion.
//
// Un JWT a trois parties en base64, séparées par des points : en-tête . contenu . signature.
// Le contenu est SIGNÉ (personne ne peut le modifier sans la clé) mais pas CHIFFRÉ :
// n'importe qui peut le lire. Il ne contient donc que le strict nécessaire, jamais l'email.
//
// La vérification (signature, algorithme, expiration) est faite par le décodeur de JwtConfig,
// puis TokenVersionConverter compare la version du token à celle de la base.
@Service
public class JwtService {

    // Noms des champs propres à Gamebase dans le token
    public static final String CLAIM_ROLE = "role";
    public static final String CLAIM_VERSION = "ver";

    private final JwtEncoder encoder;
    private final Clock clock;
    private final Duration validity;

    // @Value lit gamebase.jwt.validity ("7d") et le convertit en Duration
    public JwtService(JwtEncoder encoder, Clock clock, @Value("${gamebase.jwt.validity}") Duration validity) {
        this.encoder = encoder;
        this.clock = clock;
        this.validity = validity;
    }

    public String createToken(User user) {
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(user.getId().toString())                  // sub : l'id du compte
                .claim(CLAIM_ROLE, user.getRole().name())          // role : USER ou ADMIN
                .claim(CLAIM_VERSION, user.getTokenVersion())      // ver : users.token_version
                .issuedAt(now)                                     // iat : date de création
                .expiresAt(now.plus(validity))                     // exp : date d'expiration
                .build();
        // L'algorithme est écrit dans l'en-tête ; le décodeur n'accepte que celui-ci
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    // Durée de vie du token, reprise par le cookie (Max-Age) pour qu'ils expirent ensemble
    public Duration getValidity() {
        return validity;
    }
}
