package me.gamebase.dto;

import java.util.List;

// Résultat du contrôle de cohérence entre PostgreSQL et MongoDB (GET /api/admin/consistency).
// entriesChecked / documentsChecked : nombre de fiches (PostgreSQL) et de documents (MongoDB) comparés.
// orphanDocuments : documents MongoDB sans fiche PostgreSQL. Invisibles sur le site, mais ce sont
//   de vraies incohérences (suppression MongoDB ratée après le commit, compensation ratée).
// entriesWithoutDocument : fiches sans document MongoDB. Souvent normal : une fiche qui n'a que les
//   champs communs (les catalysts, beaucoup d'armes du jeu d'essai) est affichée avec data = {}.
public record ConsistencyReportDto(
        int entriesChecked,
        int documentsChecked,
        List<EntryKeyDto> orphanDocuments,
        List<EntryKeyDto> entriesWithoutDocument) {
}
