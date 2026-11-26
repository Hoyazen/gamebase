package me.gamebase.dto;

// Réponse de GET /api/me/favorites/{game}/{category}/{slug} : la fiche est-elle en favori ?
public record FavoriteStatusDto(boolean favorite) {
}
