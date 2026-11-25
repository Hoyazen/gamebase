-- V2 : descriptions et ordre des catégories, demandés par la maquette de la page jeu (SilverPalace.dc.html).
-- V1 est déjà commitée et appliquée : on ne la modifie pas, on ajoute ce nouveau fichier.
-- Flyway voit que la base est en version 1 et n'exécute que ce V2.

-- Texte sous le logo du jeu ("Characters, tier list, weapons, artefacts and guides for Silver Palace.")
ALTER TABLE games ADD COLUMN description VARCHAR(500);

-- Tuiles de la section "Database" : un texte court et une image par catégorie (facultatifs)
ALTER TABLE categories ADD COLUMN description VARCHAR(255);
ALTER TABLE categories ADD COLUMN image VARCHAR(255);

-- Ordre d'affichage des catégories (characters avant weapons, ...).
-- NOT NULL DEFAULT 0 : les catégories déjà en base reçoivent 0, ce qui évite une erreur sur les lignes existantes.
-- Pas de UNIQUE : deux catégories peuvent avoir la même position, elles sont alors triées par id.
ALTER TABLE categories ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
ALTER TABLE categories ADD CONSTRAINT chk_categories_position CHECK (position >= 0);
