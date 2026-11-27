package me.gamebase.config;

import java.io.IOException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.stereotype.Component;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

// RÃ©ponses de Spring Security quand une requÃªte est refusÃ©e, au mÃªme format ProblemDetail
// que les autres erreurs de l'API (GlobalExceptionHandler). Ces refus arrivent dans les filtres
// de sÃ©curitÃ©, avant les controllers : le GlobalExceptionHandler ne les voit pas.
//   - 401 : pas connectÃ©, ou token refusÃ© (expirÃ©, modifiÃ©, rÃ©voquÃ©) ;
//   - 403 : connectÃ© mais pas le droit (rÃ´le), ou token CSRF absent ou faux.
// Les messages sont fixes et ne disent pas POURQUOI un token est refusÃ©.
@Component
public class SecurityErrorHandler implements AuthenticationEntryPoint, AccessDeniedHandler {

    private static final Logger log = LoggerFactory.getLogger(SecurityErrorHandler.class);

    private final AuthCookies authCookies;

    public SecurityErrorHandler(AuthCookies authCookies) {
        this.authCookies = authCookies;
    }

    // 401
    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
            AuthenticationException exception) throws IOException {
        logAdminRefusal(request, HttpStatus.UNAUTHORIZED);
        // Le navigateur a envoyÃ© un cookie qui ne vaut plus rien : on le supprime,
        // sinon il continuerait Ã  l'envoyer Ã  chaque requÃªte
        if (AuthCookies.read(request).isPresent()) {
            response.addHeader(HttpHeaders.SET_COOKIE, authCookies.clear().toString());
        }
        write(response, HttpStatus.UNAUTHORIZED, "Authentication required.");
    }

    // 403
    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response,
            AccessDeniedException exception) throws IOException {
        logAdminRefusal(request, HttpStatus.FORBIDDEN);
        String detail = exception instanceof CsrfException
                ? "Missing or invalid CSRF token."
                : "Access denied.";
        write(response, HttpStatus.FORBIDDEN, detail);
    }

    // OWASP A09 : un refus sur l'espace admin est Ã©crit dans les logs. Un compte USER (ou un visiteur)
    // qui essaie les routes admin est un signal Ã  surveiller : il cherche peut-Ãªtre une faille.
    // On Ã©crit l'id du compte (jamais l'email ni le token) et l'IP (getRemoteAddr, comme la limite
    // des tentatives : X-Forwarded-For peut Ãªtre Ã©crit par n'importe quel client).
    // getRequestURI() renvoie l'adresse telle qu'envoyÃ©e, encore encodÃ©e (%0A pour un retour Ã  la ligne) :
    // une adresse piÃ©gÃ©e ne peut donc pas ajouter de fausse ligne dans les logs.
    private static void logAdminRefusal(HttpServletRequest request, HttpStatus status) {
        if (!SecurityConfig.ADMIN_ROUTES.matches(request)) {
            return;
        }
        log.warn("Admin access refused: status={} method={} path={} user={} ip={}",
                status.value(), request.getMethod(), request.getRequestURI(), currentUserId(), request.getRemoteAddr());
    }

    // Id du compte connectÃ© (le "sub" du token), ou "anonymous" pour un visiteur.
    // Pour un 401, le token a Ã©tÃ© refusÃ© : il n'y a pas de compte connectÃ©.
    private static String currentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication instanceof JwtAuthenticationToken ? authentication.getName() : "anonymous";
    }

    // Le JSON est Ã©crit Ã  la main : les textes sont fixes, aucune donnÃ©e de la requÃªte n'y est recopiÃ©e
    private static void write(HttpServletResponse response, HttpStatus status, String detail) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"type\":\"about:blank\",\"title\":\"" + status.getReasonPhrase()
                + "\",\"status\":" + status.value() + ",\"detail\":\"" + detail + "\"}");
    }
}
