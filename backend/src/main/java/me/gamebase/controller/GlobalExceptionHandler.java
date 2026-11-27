package me.gamebase.controller;

import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import me.gamebase.service.ConflictException;
import me.gamebase.service.IncorrectPasswordException;
import me.gamebase.service.InvalidCredentialsException;
import me.gamebase.service.NotFoundException;
import me.gamebase.service.TooManyAttemptsException;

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

    // Email ou mot de passe faux -> 401, toujours le même message
    @ExceptionHandler(InvalidCredentialsException.class)
    public ProblemDetail handleInvalidCredentials(InvalidCredentialsException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, exception.getMessage());
    }

    // Trop d'échecs de connexion -> 429 Too Many Requests
    @ExceptionHandler(TooManyAttemptsException.class)
    public ProblemDetail handleTooManyAttempts(TooManyAttemptsException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, exception.getMessage());
    }

    // Mot de passe actuel faux (changement de mot de passe, suppression du compte) -> 400,
    // avec la même forme qu'une erreur de validation : { "errors": { "currentPassword": "incorrect password" } }
    @ExceptionHandler(IncorrectPasswordException.class)
    public ProblemDetail handleIncorrectPassword(IncorrectPasswordException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Invalid request.");
        problem.setProperty("errors", Map.of(exception.getField(), exception.getMessage()));
        return problem;
    }

    // Pseudo déjà pris -> 409 Conflict
    @ExceptionHandler(ConflictException.class)
    public ProblemDetail handleConflict(ConflictException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, exception.getMessage());
    }

    // Corps de requête invalide (@Valid sur un @RequestBody) -> 400, avec la liste des champs en erreur :
    // { "detail": "Invalid request.", "errors": { "password": "must be at least 12 characters" } }
    // Le front affiche chaque message sous son champ. La valeur envoyée n'est jamais recopiée
    // dans la réponse (elle pourrait être un mot de passe).
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException exception, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        // TreeMap : champs dans l'ordre alphabétique, réponse toujours identique pour les mêmes erreurs.
        // Si un champ a plusieurs erreurs, on garde la première.
        Map<String, String> errors = new TreeMap<>();
        exception.getBindingResult().getFieldErrors()
                .forEach(error -> errors.putIfAbsent(error.getField(), error.getDefaultMessage()));

        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Invalid request.");
        problem.setProperty("errors", errors);
        return handleExceptionInternal(exception, problem, headers, HttpStatus.BAD_REQUEST, request);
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
