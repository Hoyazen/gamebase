package me.gamebase.dto;

import java.util.List;

import me.gamebase.model.Tier;

// Un tier de la tier list : sa lettre ("SSS" dans le JSON), son libellé, sa description
// et ses fiches dans l'ordre d'affichage.
// label et description valent null si la tier list n'a pas décrit ce tier (table tier_list_tiers).
// entries est une liste vide (pas null) pour un tier décrit mais encore sans fiche.
public record TierDto(Tier tier, String label, String description, List<TierEntryDto> entries) {
}
