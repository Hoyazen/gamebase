-- Textes de la page jeu et ordre des catégories.

ALTER TABLE games ADD COLUMN description VARCHAR(500);

ALTER TABLE categories ADD COLUMN description VARCHAR(255);
ALTER TABLE categories ADD COLUMN image VARCHAR(255);

-- DEFAULT 0 pour que les catégories déjà en base passent le NOT NULL.
-- Pas de UNIQUE : à position égale, on trie par id.
ALTER TABLE categories ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
ALTER TABLE categories ADD CONSTRAINT chk_categories_position CHECK (position >= 0);
