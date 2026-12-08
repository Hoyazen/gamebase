-- Textes des pages de liste et nom court des fiches.

-- Phrase sous le titre de la liste
ALTER TABLE categories ADD COLUMN intro VARCHAR(255);

-- Nom d'une fiche au singulier (« Search a weapon… »)
ALTER TABLE categories ADD COLUMN item_name VARCHAR(50);

-- Affiché sur les cartes à la place du nom complet s'il existe
ALTER TABLE entries ADD COLUMN short_name VARCHAR(100);
