package me.gamebase.service;

// Lancée par un service quand un jeu, une catégorie ou une fiche n'existe pas.
// Le GlobalExceptionHandler la transforme en réponse HTTP 404.
// RuntimeException : pas besoin de "throws" sur chaque méthode qui la laisse passer.
public class NotFoundException extends RuntimeException {

    public NotFoundException(String message) {
        super(message);
    }
}
