package me.gamebase.dto;

import java.time.LocalDate;
import java.util.Map;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Corps de PUT /api/admin/games/{game}/{category}/{slug} : la fiche modifiée, en entier.
// Pas de slug : il ne change jamais. Le jeu, la catégorie et le slug viennent de l'adresse
// (un champ en plus dans le JSON est ignoré).
// version : celle reçue en ouvrant le formulaire (GET admin). Si la fiche a été modifiée depuis,
// le service répond 409 au lieu d'écraser la modification de l'autre admin (verrou optimiste).
public record EntryUpdateRequest(
        @NotNull Integer version,
        @NotBlank @Size(max = 150) String name,
        @Size(max = 100) String shortName,
        @Min(1) @Max(Short.MAX_VALUE) Short rarity,
        @Pattern(regexp = ImageRules.REGEX, message = ImageRules.MESSAGE) String image,
        LocalDate releaseDate,
        @NotNull @ValidEntryData Map<String, Object> data) {
}
