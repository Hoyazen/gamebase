package me.gamebase.controller;

// Règles des slugs, partagées par les controllers et les DTO de l'admin.
public final class SlugRules {

    // Minuscules, chiffres et tirets simples. Pas de tiret bas : il sépare slug et variante d'image.
    public static final String REGEX = "^[a-z0-9]+(-[a-z0-9]+)*$";
    public static final String MESSAGE = "must contain only lowercase letters, digits and hyphens";
    // comme les colonnes slug (VARCHAR(100))
    public static final int MAX = 100;

    private SlugRules() {
    }
}
