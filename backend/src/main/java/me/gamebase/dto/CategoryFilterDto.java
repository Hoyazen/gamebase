package me.gamebase.dto;

import me.gamebase.model.CategoryFilter;

// iconFolder est null pour des boutons texte
public record CategoryFilterDto(String attribute, String label, String iconFolder) {

    public static CategoryFilterDto from(CategoryFilter filter) {
        return new CategoryFilterDto(filter.getAttribute(), filter.getLabel(), filter.getIconFolder());
    }
}
