package me.gamebase.service;

// Le mot de passe actuel, redemandé pour changer de mot de passe ou supprimer le compte, est faux.
// Le GlobalExceptionHandler la transforme en 400 avec le champ en cause, comme une erreur de validation :
// le front affiche le message sous ce champ.
// Pas un 401 : l'utilisateur EST connecté (son token est valable), c'est la donnée saisie qui est fausse.
public class IncorrectPasswordException extends RuntimeException {

    // Nom du champ du formulaire ("currentPassword" ou "password")
    private final String field;

    public IncorrectPasswordException(String field) {
        super("incorrect password");
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
