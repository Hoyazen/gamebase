package me.gamebase.dto;

// Règle des chemins d'images envoyés par l'admin (entries.image et les valeurs de data.images).
// Seulement un fichier .webp du dossier /images du site, selon la convention du projet :
//   /images/<jeu>/<dossier>/<slug>.webp, avec une variante facultative (_card, _full).
// Refusés : une adresse d'un autre site (https://…), un "javascript:…", un SVG, un "../".
// Le serveur ne peut pas vérifier que le fichier existe (les images sont dans le front) :
// le formulaire de l'admin montrera un aperçu (4c).
public final class ImageRules {

    public static final String REGEX = "^/images/[a-z0-9-]+/[a-z0-9-]+/[a-z0-9-]+(_[a-z]+)?\\.webp$";
    public static final String MESSAGE = "must be a path like /images/<game>/<folder>/<name>.webp";

    private ImageRules() {
    }
}
