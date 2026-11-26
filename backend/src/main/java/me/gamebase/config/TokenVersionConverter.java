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

// Appelé par Spring Security après le décodeur (signature, algorithme et expiration déjà vérifiés) :
// transforme le token en "utilisateur connecté" pour le reste de la requête.
//
// C'est ici qu'on vérifie token_version : le compte est relu en base, et le token est refusé
// si le compte n'existe plus, si sa version a augmenté ou si son rôle a changé.
// Une requête de plus par appel connecté : c'est le prix de la révocation immédiate.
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
            // Nimbus lit les nombres JSON comme des Long ; un "ver" absent ou qui n'est pas un nombre
            // fait échouer le cast et refuse le token
            tokenVersion = ((Number) jwt.getClaim(JwtService.CLAIM_VERSION)).longValue();
        } catch (NumberFormatException | ClassCastException | NullPointerException e) {
            throw new InvalidBearerTokenException("Invalid token");
        }

        if (role == null || !authService.isTokenStillValid(userId, tokenVersion, role)) {
            // InvalidBearerTokenException : Spring Security répond 401 (SecurityErrorHandler)
            throw new InvalidBearerTokenException("Token revoked");
        }

        // "ROLE_ADMIN" : préfixe attendu par hasRole("ADMIN") dans SecurityConfig.
        // Le nom de l'utilisateur connecté est son id (le "sub" du token).
        return new JwtAuthenticationToken(jwt, List.of(new SimpleGrantedAuthority("ROLE_" + role)),
                jwt.getSubject());
    }
}
