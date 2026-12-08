package me.gamebase.dto;

import java.util.List;

import me.gamebase.model.Tier;

// label et description sont null si le tier n'est pas décrit ; entries n'est jamais null.
public record TierDto(Tier tier, String label, String description, List<TierEntryDto> entries) {
}
