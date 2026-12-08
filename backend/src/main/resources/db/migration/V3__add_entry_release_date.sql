-- Date de sortie, pour le bloc « Latest character ». DATE : un jour suffit, sans heure ni fuseau.
-- Pas d'index : on cherche parmi quelques dizaines de fiches.
ALTER TABLE entries ADD COLUMN release_date DATE;
