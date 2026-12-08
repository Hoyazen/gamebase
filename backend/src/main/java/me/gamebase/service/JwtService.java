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

// Crée les JWT de connexion. Signés mais lisibles par tous : jamais l'email dedans.
@Service
public class JwtService {

    public static final String CLAIM_ROLE = "role";
    public static final String CLAIM_VERSION = "ver";

    private final JwtEncoder encoder;
    private final Clock clock;
    private final Duration validity;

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
                .issuedAt(now)
                .expiresAt(now.plus(validity))
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    // Reprise par le cookie pour qu'ils expirent ensemble
    public Duration getValidity() {
        return validity;
    }
}
