package me.gamebase.controller;

// Règles de validation des slugs reçus dans les URL, partagées par tous les controllers
// (pour ne pas recopier la même regex partout et risquer qu'elles ne disent plus la même chose).
// Utilisées dans les annotations @Pattern et @Size, qui demandent des constantes.
final class SlugRules {

    // Minuscules, chiffres et tirets, sans tiret au début, à la fin ou en double.
    // Exemples valides : "silver-palace", "bloodbath". Invalides : "Bad_Slug", "-test", "a--b".
    static final String REGEX = "^[a-z0-9]+(-[a-z0-9]+)*$";
    static final String MESSAGE = "must contain only lowercase letters, digits and hyphens";
    // Même longueur maximale que les colonnes slug de la base (VARCHAR(100))
    static final int MAX = 100;

    // Classe de constantes : on ne crée jamais d'objet SlugRules
    private SlugRules() {
    }
}
