package me.gamebase.controller;

// Règles de validation des slugs, partagées par tous les controllers et par les DTO d'écriture de l'admin
// (pour ne pas recopier la même regex partout et risquer qu'elles ne disent plus la même chose).
// Utilisées dans les annotations @Pattern et @Size, qui demandent des constantes.
// Publique depuis l'étape 4b : le slug d'une nouvelle fiche arrive dans le corps (EntryCreateRequest, package dto).
public final class SlugRules {

    // Minuscules, chiffres et tirets, sans tiret au début, à la fin ou en double.
    // Exemples valides : "silver-palace", "bloodbath". Invalides : "Bad_Slug", "-test", "a--b".
    // Pas de tiret bas : il sépare le slug de la variante dans les noms d'images (cinderella_card.webp).
    public static final String REGEX = "^[a-z0-9]+(-[a-z0-9]+)*$";
    public static final String MESSAGE = "must contain only lowercase letters, digits and hyphens";
    // Même longueur maximale que les colonnes slug de la base (VARCHAR(100))
    public static final int MAX = 100;

    // Classe de constantes : on ne crée jamais d'objet SlugRules
    private SlugRules() {
    }
}
