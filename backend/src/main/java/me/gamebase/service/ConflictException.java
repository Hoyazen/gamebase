package me.gamebase.service;

// -> 409 (pseudo ou slug déjà pris, version dépassée)
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
