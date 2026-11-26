package me.gamebase.service;

// La demande est valide mais entre en conflit avec une donnée existante (pseudo déjà pris).
// Le GlobalExceptionHandler la transforme en 409 Conflict.
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
