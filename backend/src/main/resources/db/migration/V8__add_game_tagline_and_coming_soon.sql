-- V8 : cartes des jeux sur l'accueil de Gamebase (maquette Main).

-- Jeu annoncé mais sans base de données encore : carte « Coming soon » grisée, pas de lien,
-- et l'API répond 404 sur sa page. NOT NULL DEFAULT FALSE : les jeux déjà en base restent visibles.
ALTER TABLE games ADD COLUMN coming_soon BOOLEAN NOT NULL DEFAULT FALSE;

-- Ligne courte sous le logo de la carte (« Characters · Tier list · Guides · Builds »).
-- Facultative : plus courte que description, qui est le texte de la page du jeu.
ALTER TABLE games ADD COLUMN tagline VARCHAR(150);
