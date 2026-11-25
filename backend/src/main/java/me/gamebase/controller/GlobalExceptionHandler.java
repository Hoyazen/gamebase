package me.gamebase.controller;

import java.util.stream.Collectors;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import me.gamebase.service.NotFoundException;

// Transforme les exceptions en réponses HTTP propres, pour tous les controllers à la fois
// (sans elle, il faudrait un try/catch dans chaque méthode).
//
// Les erreurs utilisent ProblemDetail, le format standard des erreurs d'API (RFC 9457) :
// { "type": "about:blank", "title": "Not Found", "status": 404, "detail": "...", "instance": "/api/..." }
//
// ResponseEntityExceptionHandler (fourni par Spring) gère déjà les erreurs standard dans ce format :
// route inconnue (404), méthode non autorisée (405), ... On ajoute seulement nos propres cas.
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    // Jeu, catégorie ou fiche introuvable -> 404 avec le message du service
    @ExceptionHandler(NotFoundException.class)
    public ProblemDetail handleNotFound(NotFoundException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, exception.getMessage());
    }

    // Paramètre invalide (@Pattern, @Size sur un @PathVariable) -> 400.
    // Par défaut, Spring répond seulement "Validation failure" : on remplace ce texte par un message
    // qui dit quel paramètre est faux et pourquoi, par exemple "game: must contain only lowercase letters...".
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(
            HandlerMethodValidationException exception, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        String detail = exception.getParameterValidationResults().stream()
                .flatMap(result -> result.getResolvableErrors().stream()
                        .map(error -> result.getMethodParameter().getParameterName()
                                + ": " + error.getDefaultMessage()))
                .collect(Collectors.joining("; "));

        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail);
        return handleExceptionInternal(exception, problem, headers, HttpStatus.BAD_REQUEST, request);
    }
}
