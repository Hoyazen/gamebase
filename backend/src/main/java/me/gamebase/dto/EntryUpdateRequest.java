package me.gamebase.dto;

import java.time.LocalDate;
import java.util.Map;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Fiche modifiée, en entier. Pas de slug : il ne change pas.
// version : celle lue à l'ouverture du formulaire, 409 si la fiche a changé depuis.
public record EntryUpdateRequest(
        @NotNull Integer version,
        @NotBlank @Size(max = 150) String name,
        @Size(max = 100) String shortName,
        @Min(1) @Max(Short.MAX_VALUE) Short rarity,
        @Pattern(regexp = ImageRules.REGEX, message = ImageRules.MESSAGE) String image,
        LocalDate releaseDate,
        @NotNull @ValidEntryData Map<String, Object> data) {
}
