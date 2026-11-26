package me.gamebase.service;

// Connexion refusée : email inconnu OU mauvais mot de passe.
// Un seul cas et un seul message pour les deux, pour ne pas révéler si un email a un compte
// (énumération des comptes). Le GlobalExceptionHandler la transforme en 401.
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("Invalid email or password.");
    }
}
