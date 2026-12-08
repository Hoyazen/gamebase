package me.gamebase.service;

// Mot de passe redemandé incorrect -> 400 sur le champ. Pas 401 : l'utilisateur est bien connecté.
public class IncorrectPasswordException extends RuntimeException {

    // "currentPassword" ou "password"
    private final String field;

    public IncorrectPasswordException(String field) {
        super("incorrect password");
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
