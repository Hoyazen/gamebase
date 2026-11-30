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

// Configuration de Spring Security : qui a le droit d'appeler quelle route, et comment on le sait.
@Configuration
public class SecurityConfig {

    // Routes accessibles sans être connecté. Toutes les autres demandent une connexion (refus par défaut) :
    // une route oubliée ici est protégée, pas ouverte.
    // Cette liste sert à deux endroits : les règles d'accès, et resolveToken (plus bas).
    static final RequestMatcher PUBLIC_ROUTES = new OrRequestMatcher(
            pathPattern(HttpMethod.GET, "/api/games/**"),       // tout le contenu du site
            pathPattern(HttpMethod.GET, "/api/auth/csrf"),
            pathPattern(HttpMethod.POST, "/api/auth/register"),
            pathPattern(HttpMethod.POST, "/api/auth/login"),
            pathPattern(HttpMethod.POST, "/api/auth/logout"),
            // Healthcheck de Docker (étape 5d) : appelé sans connexion depuis le conteneur lui-même.
            // Il ne répond que {"status":"UP"} ; Caddy ne transmet que /api/*, donc il n'est pas joignable
            // depuis Internet.
            pathPattern(HttpMethod.GET, "/actuator/health"),
            // page d'erreur de Spring Boot : sans elle, une erreur 400 ou 404 deviendrait un 401
            pathPattern("/error"));

    // Espace admin : réservé au rôle ADMIN. Sert aussi à SecurityErrorHandler, qui écrit dans les logs
    // chaque refus sur ces routes.
    static final RequestMatcher ADMIN_ROUTES = pathPattern("/api/admin/**");

    // BCrypt : hash lent exprès (environ 0,1 s), avec un sel aléatoire différent pour chaque mot de passe.
    // Deux comptes avec le même mot de passe ont donc des hash différents.
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // @ConditionalOnWebApplication : la chaîne de filtres n'est créée que pour une application web.
    // Le profil "seed" (étape 5e) démarre l'application SANS serveur web, juste pour charger les données :
    // il n'y a alors ni requêtes à filtrer, ni HttpSecurity, et sans cette condition le démarrage échouait.
    // Le reste de la classe (PasswordEncoder, CORS) reste créé dans tous les cas.
    @Bean
    @ConditionalOnWebApplication
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtDecoder jwtDecoder,
            TokenVersionConverter tokenVersionConverter, SecurityErrorHandler errorHandler,
            @Value("${gamebase.auth.cookie-secure}") boolean cookieSecure) throws Exception {

        // Token CSRF dans un cookie XSRF-TOKEN, que le front lit et renvoie dans l'en-tête X-XSRF-TOKEN.
        // withHttpOnlyFalse : le front doit pouvoir le lire. Ce n'est pas un secret contre une faille XSS
        // (un script sur la page peut de toute façon envoyer des requêtes) : il sert contre les AUTRES sites,
        // qui ne peuvent ni lire ce cookie ni écrire cet en-tête.
        CookieCsrfTokenRepository csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepository.setCookieCustomizer(cookie -> cookie.sameSite("Strict").secure(cookieSecure));

        http
                // Aucune session côté serveur : tout ce qu'il faut savoir est dans le token
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // CSRF actif, réglé pour une application React (spa) avec le cookie ci-dessus.
                // ATTENTION : le support JWT de Spring Security désactive le CSRF pour toute requête qui
                // contient un token, parce qu'il suppose un token dans l'en-tête Authorization (qu'un autre site
                // ne peut pas ajouter). Ici le token est dans un COOKIE, que le navigateur envoie tout seul :
                // le CSRF reste donc nécessaire. Le post-processeur remet la règle standard
                // (POST, PUT, PATCH, DELETE toujours protégés). Testé dans SecurityIntegrationTest.
                .csrf(csrf -> csrf.spa()
                        .csrfTokenRepository(csrfRepository)
                        .withObjectPostProcessor(new ObjectPostProcessor<CsrfFilter>() {
                            @Override
                            public <O extends CsrfFilter> O postProcess(O filter) {
                                filter.setRequireCsrfProtectionMatcher(CsrfFilter.DEFAULT_CSRF_MATCHER);
                                return filter;
                            }
                        }))

                // CORS : utilise le bean corsConfigurationSource ci-dessous
                .cors(Customizer.withDefaults())

                // Règles d'accès, lues dans l'ordre : la première qui correspond s'applique
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(PUBLIC_ROUTES).permitAll()
                        // Espace admin (étape 4) : 401 pour un visiteur, 403 pour un USER
                        .requestMatchers(ADMIN_ROUTES).hasRole("ADMIN")
                        .anyRequest().authenticated())

                // Connexion par JWT : lu dans le cookie, vérifié par le décodeur de JwtConfig,
                // puis par TokenVersionConverter (token_version et rôle comparés à la base)
                .oauth2ResourceServer(oauth2 -> oauth2
                        .bearerTokenResolver(SecurityConfig::resolveToken)
                        .jwt(jwt -> jwt.decoder(jwtDecoder).jwtAuthenticationConverter(tokenVersionConverter))
                        .authenticationEntryPoint(errorHandler)
                        .accessDeniedHandler(errorHandler))

                // Mêmes réponses 401 / 403 pour les refus qui ne viennent pas du token (pas de cookie, CSRF)
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(errorHandler)
                        .accessDeniedHandler(errorHandler));

        return http.build();
    }

    // Où trouver le token : dans le cookie access_token (et pas dans l'en-tête Authorization).
    // Sur une route publique, on ignore le cookie : sinon un cookie expiré ferait répondre 401
    // à GET /api/games, et tout le site serait cassé jusqu'à ce que le cookie disparaisse.
    static String resolveToken(HttpServletRequest request) {
        if (PUBLIC_ROUTES.matches(request)) {
            return null;
        }
        return AuthCookies.read(request).orElse(null);
    }

    // CORS : seul le front (FRONT_URL) peut appeler l'API depuis un navigateur.
    // En développement, le proxy de Vite fait que le navigateur ne voit qu'une seule origine :
    // cette règle sert surtout en production, si le front et l'API ont des adresses différentes.
    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${gamebase.cors.allowed-origin}") String allowedOrigin) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of(allowedOrigin));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
        config.setAllowedHeaders(List.of("Content-Type", "X-XSRF-TOKEN"));
        // Autorise l'envoi des cookies (connexion et CSRF)
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}
