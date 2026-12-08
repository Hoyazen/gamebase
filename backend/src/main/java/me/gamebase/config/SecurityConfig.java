package me.gamebase.config;

import static org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher.pathPattern;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.ObjectPostProcessor;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import jakarta.servlet.http.HttpServletRequest;

// Règles d'accès aux routes de l'API.
@Configuration
public class SecurityConfig {

    // Routes publiques. Tout le reste demande une connexion : une route oubliée ici reste protégée.
    static final RequestMatcher PUBLIC_ROUTES = new OrRequestMatcher(
            pathPattern(HttpMethod.GET, "/api/games/**"),       // tout le contenu du site
            pathPattern(HttpMethod.GET, "/api/auth/csrf"),
            pathPattern(HttpMethod.POST, "/api/auth/register"),
            pathPattern(HttpMethod.POST, "/api/auth/login"),
            pathPattern(HttpMethod.POST, "/api/auth/logout"),
            // Healthcheck Docker, non joignable depuis Internet (Caddy ne transmet que /api/*)
            pathPattern(HttpMethod.GET, "/actuator/health"),
            // sinon une erreur 400 ou 404 deviendrait un 401
            pathPattern("/error"));

    // Aussi utilisé par SecurityErrorHandler pour logger les refus
    static final RequestMatcher ADMIN_ROUTES = pathPattern("/api/admin/**");

    // BCrypt : hash lent avec un sel aléatoire par mot de passe
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Pas de filtres sans serveur web (profil seed), sinon le démarrage échoue
    @Bean
    @ConditionalOnWebApplication
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtDecoder jwtDecoder,
            TokenVersionConverter tokenVersionConverter, SecurityErrorHandler errorHandler,
            @Value("${gamebase.auth.cookie-secure}") boolean cookieSecure) throws Exception {

        // Cookie lisible par le front, qui le renvoie dans X-XSRF-TOKEN. Un autre site ne peut pas le lire.
        CookieCsrfTokenRepository csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepository.setCookieCustomizer(cookie -> cookie.sameSite("Strict").secure(cookieSecure));

        http
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // Spring désactive le CSRF quand il y a un JWT, mais notre token est dans un cookie
                // envoyé automatiquement : on remet la règle standard (testé dans SecurityIntegrationTest).
                .csrf(csrf -> csrf.spa()
                        .csrfTokenRepository(csrfRepository)
                        .withObjectPostProcessor(new ObjectPostProcessor<CsrfFilter>() {
                            @Override
                            public <O extends CsrfFilter> O postProcess(O filter) {
                                filter.setRequireCsrfProtectionMatcher(CsrfFilter.DEFAULT_CSRF_MATCHER);
                                return filter;
                            }
                        }))

                .cors(Customizer.withDefaults())

                // La première règle qui correspond s'applique
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(PUBLIC_ROUTES).permitAll()
                        // 401 pour un visiteur, 403 pour un USER
                        .requestMatchers(ADMIN_ROUTES).hasRole("ADMIN")
                        .anyRequest().authenticated())

                // JWT lu dans le cookie, puis comparé à la base par TokenVersionConverter
                .oauth2ResourceServer(oauth2 -> oauth2
                        .bearerTokenResolver(SecurityConfig::resolveToken)
                        .jwt(jwt -> jwt.decoder(jwtDecoder).jwtAuthenticationConverter(tokenVersionConverter))
                        .authenticationEntryPoint(errorHandler)
                        .accessDeniedHandler(errorHandler))

                // Mêmes réponses pour les refus hors token (pas de cookie, CSRF)
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(errorHandler)
                        .accessDeniedHandler(errorHandler));

        return http.build();
    }

    // Token lu dans le cookie. Ignoré sur les routes publiques : un cookie expiré casserait tout le site.
    static String resolveToken(HttpServletRequest request) {
        if (PUBLIC_ROUTES.matches(request)) {
            return null;
        }
        return AuthCookies.read(request).orElse(null);
    }

    // Seul le front (FRONT_URL) peut appeler l'API depuis un navigateur
    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${gamebase.cors.allowed-origin}") String allowedOrigin) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of(allowedOrigin));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
        config.setAllowedHeaders(List.of("Content-Type", "X-XSRF-TOKEN"));
        // cookies de connexion et CSRF
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}
