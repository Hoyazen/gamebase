package me.gamebase.service;

// Trop d'échecs de connexion récents pour cet email ou cette adresse IP.
// Le GlobalExceptionHandler la transforme en 429 Too Many Requests.
public class TooManyAttemptsException extends RuntimeException {

    public TooManyAttemptsException() {
        super("Too many attempts. Try again later.");
    }
}
