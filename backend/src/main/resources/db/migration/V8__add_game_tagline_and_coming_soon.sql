-- Cartes des jeux sur l'accueil.

-- Jeu annoncé sans données : carte grisée sans lien, et 404 sur sa page
ALTER TABLE games ADD COLUMN coming_soon BOOLEAN NOT NULL DEFAULT FALSE;

-- Ligne courte de la carte, description restant le texte de la page du jeu
ALTER TABLE games ADD COLUMN tagline VARCHAR(150);
