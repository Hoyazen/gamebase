package me.gamebase.seed;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import me.gamebase.model.Tier;

// Forme d'un fichier db/seed/<jeu>.json, lu par Jackson.
// Chaque fiche sert à la fois pour PostgreSQL et pour MongoDB.
public record GameSeed(
        String slug,
        String name,
        String description,
        String logo,
        String banner,
        // facultatif
        String notice,
        // facultative
        String tagline,
        // Boolean : absent du JSON = null = false
        Boolean comingSoon,
        // l'ordre donne la position
        List<CategorySeed> categories,
        // facultative
        TierListSeed tierList) {

    public record TierListSeed(
            String title,
            String intro,
            String patch,
            // obligatoire, écrite dans le fichier pour ne pas changer à chaque redémarrage
            LocalDate updatedAt,
            // "characters"
            String category,
            // l'ordre d'affichage vient de l'enum Tier, pas du fichier
            List<TierSeed> tiers) {
    }

    public record TierSeed(
            // une valeur inconnue ("Z") est refusée à la lecture
            Tier tier,
            String label,
            String description,
            // dans l'ordre d'affichage
            List<String> entries) {
    }

    public record CategorySeed(
            String slug,
            String name,
            String description,
            String image,
            String intro,
            String itemName,
            // facultatifs : null -> 'card' et true par défaut
            String cardStyle,
            Boolean hasDetails,
            // facultatifs, l'ordre donne la position
            List<FilterSeed> filters,
            List<EntrySeed> entries) {
    }

    public record FilterSeed(
            // "element"
            String attribute,
            // "Element"
            String label,
            // "elements", facultatif
            String iconFolder) {
    }

    public record EntrySeed(
            String slug,
            String name,
            // facultatif ("Bloodbath")
            String shortName,
            // null pour les artefacts et catalysts
            Short rarity,
            // facultative, "2026-11-01"
            LocalDate releaseDate,
            // null = pas encore de détail
            Map<String, Object> data) {
    }
}
