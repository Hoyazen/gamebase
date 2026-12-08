package me.gamebase.dto;

import java.util.List;

// orphanDocuments : vraies incohérences (invisibles sur le site).
// entriesWithoutDocument : souvent normal, une fiche sans détail s'affiche avec data = {}.
public record ConsistencyReportDto(
        int entriesChecked,
        int documentsChecked,
        List<EntryKeyDto> orphanDocuments,
        List<EntryKeyDto> entriesWithoutDocument) {
}
