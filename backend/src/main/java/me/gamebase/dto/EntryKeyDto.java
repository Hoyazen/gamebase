package me.gamebase.dto;

// Les trois slugs d'une fiche. Un record compare ses champs, donc utilisable dans un Set.
public record EntryKeyDto(String game, String category, String slug) {
}
