package me.gamebase.config;

import java.util.List;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import me.gamebase.service.AuthService;
import me.gamebase.service.JwtService;

// Compare le token à la base (compte, token_version, rôle) pour pouvoir le révoquer tout de suite.
// Coûte une requête par appel connecté.
@Component
public class TokenVersionConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final AuthService authService;

    public TokenVersionConverter(AuthService authService) {
        this.authService = authService;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        long userId;
        long tokenVersion;
        String role = jwt.getClaimAsString(JwtService.CLAIM_ROLE);
        try {
            userId = Long.parseLong(jwt.getSubject());
            // "ver" absent ou pas un nombre : le cast échoue et le token est refusé
            tokenVersion = ((Number) jwt.getClaim(JwtService.CLAIM_VERSION)).longValue();
        } catch (NumberFormatException | ClassCastException | NullPointerException e) {
            throw new InvalidBearerTokenException("Invalid token");
        }

        if (role == null || !authService.isTokenStillValid(userId, tokenVersion, role)) {
            // répond 401
            throw new InvalidBearerTokenException("Token revoked");
        }

        // préfixe ROLE_ attendu par hasRole("ADMIN")
        return new JwtAuthenticationToken(jwt, List.of(new SimpleGrantedAuthority("ROLE_" + role)),
                jwt.getSubject());
    }
}
