package me.gamebase.service;

// -> 429, trop d'échecs récents pour cet email ou cette IP
public class TooManyAttemptsException extends RuntimeException {

    public TooManyAttemptsException() {
        super("Too many attempts. Try again later.");
    }
}
