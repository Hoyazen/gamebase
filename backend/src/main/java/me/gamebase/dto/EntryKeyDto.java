package me.gamebase.dto;

// Les trois clés qui identifient une fiche dans les deux bases :
// game = games.slug, category = categories.slug, slug = entries.slug (et les mêmes champs dans MongoDB).
// Un slug n'est unique que dans sa catégorie : il faut les trois pour comparer.
// Un record a equals et hashCode calculés sur ses trois champs : il peut servir de clé dans un Set.
public record EntryKeyDto(String game, String category, String slug) {
}
