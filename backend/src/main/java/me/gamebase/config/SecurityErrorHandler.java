package me.gamebase.config;

import java.io.IOException;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.stereotype.Component;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

// Réponses de Spring Security quand une requête est refusée, au même format ProblemDetail
// que les autres erreurs de l'API (GlobalExceptionHandler). Ces refus arrivent dans les filtres
// de sécurité, avant les controllers : le GlobalExceptionHandler ne les voit pas.
//   - 401 : pas connecté, ou token refusé (expiré, modifié, révoqué) ;
//   - 403 : connecté mais pas le droit (rôle), ou token CSRF absent ou faux.
// Les messages sont fixes et ne disent pas POURQUOI un token est refusé.
@Component
public class SecurityErrorHandler implements AuthenticationEntryPoint, AccessDeniedHandler {

    private final AuthCookies authCookies;

    public SecurityErrorHandler(AuthCookies authCookies) {
        this.authCookies = authCookies;
    }

    // 401
    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
            AuthenticationException exception) throws IOException {
        // Le navigateur a envoyé un cookie qui ne vaut plus rien : on le supprime,
        // sinon il continuerait à l'envoyer à chaque requête
        if (AuthCookies.read(request).isPresent()) {
            response.addHeader(HttpHeaders.SET_COOKIE, authCookies.clear().toString());
        }
        write(response, HttpStatus.UNAUTHORIZED, "Authentication required.");
    }

    // 403
    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response,
            AccessDeniedException exception) throws IOException {
        String detail = exception instanceof CsrfException
                ? "Missing or invalid CSRF token."
                : "Access denied.";
        write(response, HttpStatus.FORBIDDEN, detail);
    }

    // Le JSON est écrit à la main : les textes sont fixes, aucune donnée de la requête n'y est recopiée
    private static void write(HttpServletResponse response, HttpStatus status, String detail) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"type\":\"about:blank\",\"title\":\"" + status.getReasonPhrase()
                + "\",\"status\":" + status.value() + ",\"detail\":\"" + detail + "\"}");
    }
}
