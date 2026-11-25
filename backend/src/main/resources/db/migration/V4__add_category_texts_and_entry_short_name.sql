-- V4 : textes des pages de liste et nom court des fiches, demandés par les maquettes des listes.

-- Introduction affichée sous le titre de la page de liste
-- ("Every Silver Palace weapon (Mysteries). Filter by rarity or search by name, then open a weapon sheet.")
ALTER TABLE categories ADD COLUMN intro VARCHAR(255);

-- Nom d'une fiche au singulier, pour les textes de la page ("Search a weapon…", "No weapon found")
ALTER TABLE categories ADD COLUMN item_name VARCHAR(50);

-- Nom court affiché sur les cartes ("Bloodbath" pour "The Bloodbath Mystery").
-- Facultatif : sans nom court, la carte affiche le nom complet.
ALTER TABLE entries ADD COLUMN short_name VARCHAR(100);
