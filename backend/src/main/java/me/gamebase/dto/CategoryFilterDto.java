package me.gamebase.dto;

import me.gamebase.model.CategoryFilter;

// Un filtre de la page de liste : le champ des attributs à filtrer ("element"),
// le titre du groupe ("Element") et le dossier des icônes ("elements", ou null).
// L'id et la position ne sont pas envoyés : la liste arrive déjà dans le bon ordre.
public record CategoryFilterDto(String attribute, String label, String iconFolder) {

    public static CategoryFilterDto from(CategoryFilter filter) {
        return new CategoryFilterDto(filter.getAttribute(), filter.getLabel(), filter.getIconFolder());
    }
}
