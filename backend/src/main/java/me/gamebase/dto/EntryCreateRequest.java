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

// Nouvelle fiche. Jeu et catégorie viennent de l'URL : un "game" dans le JSON est ignoré (mass assignment).
// Tailles max = celles des colonnes.
public record EntryCreateRequest(
        // ne changera plus : clé dans les deux bases et dans le nom des images
        @NotNull @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE)
        String slug,
        @NotBlank @Size(max = 150) String name,
        @Size(max = 100) String shortName,
        // SMALLINT, > 0
        @Min(1) @Max(Short.MAX_VALUE) Short rarity,
        @Pattern(regexp = ImageRules.REGEX, message = ImageRules.MESSAGE) String image,
        LocalDate releaseDate,
        // {} pour une fiche sans détail
        @NotNull @ValidEntryData Map<String, Object> data) {
}
