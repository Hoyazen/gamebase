package me.gamebase.dto;

import java.time.LocalDate;
import java.util.Map;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import me.gamebase.controller.SlugRules;

// Corps de POST /api/admin/games/{game}/{category} : une nouvelle fiche.
// Seuls ces champs peuvent être envoyés. Le jeu et la catégorie viennent de l'adresse, jamais du corps :
// un champ "game" ou "category" ajouté au JSON est ignoré (protection contre le « mass assignment »).
// Les tailles maximales sont celles des colonnes de la base.
public record EntryCreateRequest(
        // Ne pourra plus changer : il sert de clé dans PostgreSQL, dans MongoDB et dans le nom des images
        @NotNull @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE)
        String slug,
        @NotBlank @Size(max = 150) String name,
        @Size(max = 100) String shortName,
        // SMALLINT et chk_entries_rarity (rarity > 0)
        @Min(1) @Max(Short.MAX_VALUE) Short rarity,
        @Pattern(regexp = ImageRules.REGEX, message = ImageRules.MESSAGE) String image,
        LocalDate releaseDate,
        // Le document MongoDB : obligatoire, {} pour une fiche sans détail
        @NotNull @ValidEntryData Map<String, Object> data) {
}
