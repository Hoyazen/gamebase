package me.gamebase.dto;

// Chemins d'images acceptés : un .webp local (/images/<jeu>/<dossier>/<slug>[_variante].webp).
// Refusés : autre site, javascript:, SVG, "../".
public final class ImageRules {

    public static final String REGEX = "^/images/[a-z0-9-]+/[a-z0-9-]+/[a-z0-9-]+(_[a-z]+)?\\.webp$";
    public static final String MESSAGE = "must be a path like /images/<game>/<folder>/<name>.webp";

    private ImageRules() {
    }
}
