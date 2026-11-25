package me.gamebase.seed;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

// Forme d'un fichier du jeu d'essai (db/seed/<jeu>.json).
// Jackson lit le JSON et remplit directement ces records : chaque champ JSON correspond
// à un champ du record portant le même nom.
//
// Un fichier = un jeu, avec ses catégories, et pour chaque catégorie ses fiches.
// Une fiche n'est écrite qu'à un seul endroit : DevDataSeeder en tire à la fois
// la ligne PostgreSQL (entries) et le document MongoDB (entry_details).
public record GameSeed(
        String slug,
        String name,
        String description,
        String logo,
        String banner,
        // Avertissement affiché en haut des fiches, facultatif
        String notice,
        // Ligne sous le logo, sur la carte de l'accueil, facultative
        String tagline,
        // true pour un jeu annoncé sans base de données. Boolean : absent du JSON, il vaut null (= false)
        Boolean comingSoon,
        // L'ordre de la liste donne la position des catégories (0, 1, 2, ...)
        List<CategorySeed> categories) {

    public record CategorySeed(
            String slug,
            String name,
            String description,
            String image,
            // Textes de la page de liste : l'introduction et le nom d'une fiche au singulier
            String intro,
            String itemName,
            // Réglages d'affichage de la liste, facultatifs : absents du JSON, ils valent null
            // et le seeder prend les valeurs par défaut ('card' et true).
            // Boolean (et pas boolean) : seul l'objet peut valoir null quand le champ est absent.
            String cardStyle,
            Boolean hasDetails,
            // Filtres de la page de liste ("Element", "Role"), facultatifs.
            // L'ordre de la liste donne leur position.
            List<FilterSeed> filters,
            List<EntrySeed> entries) {
    }

    public record FilterSeed(
            // Nom du champ dans data ("element")
            String attribute,
            // Titre du groupe ("Element")
            String label,
            // Dossier des icônes ("elements"), facultatif
            String iconFolder) {
    }

    public record EntrySeed(
            String slug,
            String name,
            // Nom court pour les cartes, facultatif ("Bloodbath")
            String shortName,
            // null pour les fiches sans rareté (artefacts, catalysts)
            Short rarity,
            // Date de sortie au format "2026-11-01", facultative (Jackson la convertit en LocalDate)
            LocalDate releaseDate,
            // Contenu libre du document MongoDB. null = pas encore de détail pour cette fiche
            Map<String, Object> data) {
    }
}
