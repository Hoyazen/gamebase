package me.gamebase.service;

// -> 401. Même message pour email inconnu ou mauvais mot de passe (pas d'énumération des comptes).
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("Invalid email or password.");
    }
}
