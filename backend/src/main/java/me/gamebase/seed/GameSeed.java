package me.gamebase.seed;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import me.gamebase.model.Tier;

// Forme d'un fichier du jeu d'essai (db/seed/<jeu>.json).
// Jackson lit le JSON et remplit directement ces records : chaque champ JSON correspond
// à un champ du record portant le même nom.
//
// Un fichier = un jeu, avec ses catégories, et pour chaque catégorie ses fiches ; plus une tier list facultative.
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
        List<CategorySeed> categories,
        // Tier list du jeu, facultative (null = pas de tier list dans le fichier)
        TierListSeed tierList) {

    public record TierListSeed(
            String title,
            String intro,
            String patch,
            // Date de mise à jour, obligatoire ("2026-11-25"). Écrite dans le fichier plutôt que
            // la date du jour : sinon elle changerait à chaque redémarrage du back.
            LocalDate updatedAt,
            // Slug de la catégorie dont les fiches sont classées ("characters")
            String category,
            // Les tiers décrits, avec leurs fiches. L'ordre des tiers dans le fichier n'a pas d'importance :
            // c'est l'enum Tier qui donne l'ordre d'affichage.
            List<TierSeed> tiers) {
    }

    public record TierSeed(
            // Jackson convertit le texte "SSS" en Tier.SSS ; une valeur inconnue ("Z") est refusée à la lecture
            Tier tier,
            String label,
            String description,
            // Slugs des fiches, dans l'ordre d'affichage (le rang dans la liste devient la position)
            List<String> entries) {
    }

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
