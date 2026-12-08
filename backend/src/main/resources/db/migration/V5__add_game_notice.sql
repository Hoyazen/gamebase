-- Avertissement en haut des fiches. Il dépend de la version du jeu, pas de la fiche, d'où sa place dans games.
-- Sans texte, le front n'affiche pas l'encadré.
ALTER TABLE games ADD COLUMN notice VARCHAR(500);
