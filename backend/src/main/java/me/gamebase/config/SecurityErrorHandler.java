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

// Réponses 401 / 403 de Spring Security, au même format que GlobalExceptionHandler
// (qui ne voit pas ces refus : ils arrivent avant les controllers).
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
        // Supprime le cookie invalide, sinon le navigateur le renvoie à chaque requête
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

    // OWASP A09 : on garde une trace des refus sur l'admin (id et IP, jamais l'email ni le token).
    // L'URI reste encodée, donc pas de fausse ligne possible dans les logs.
    private static void logAdminRefusal(HttpServletRequest request, HttpStatus status) {
        if (!SecurityConfig.ADMIN_ROUTES.matches(request)) {
            return;
        }
        log.warn("Admin access refused: status={} method={} path={} user={} ip={}",
                status.value(), request.getMethod(), request.getRequestURI(), currentUserId(), request.getRemoteAddr());
    }

    private static String currentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication instanceof JwtAuthenticationToken ? authentication.getName() : "anonymous";
    }

    // JSON écrit à la main : textes fixes, rien de la requête n'y est recopié
    private static void write(HttpServletResponse response, HttpStatus status, String detail) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"type\":\"about:blank\",\"title\":\"" + status.getReasonPhrase()
                + "\",\"status\":" + status.value() + ",\"detail\":\"" + detail + "\"}");
    }
}
