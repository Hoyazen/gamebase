-- V3 : date de sortie d'une fiche, pour le bloc "Latest character" de la page jeu.
-- DATE : un jour, sans heure ni fuseau horaire.
-- Facultative : la plupart des fiches n'en ont pas, et les fiches déjà en base reçoivent NULL.
-- Pas d'index : on cherche la plus récente parmi quelques dizaines de fiches d'une catégorie.
ALTER TABLE entries ADD COLUMN release_date DATE;
