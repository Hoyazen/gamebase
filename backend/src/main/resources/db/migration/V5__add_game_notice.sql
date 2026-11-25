-- V5 : avertissement affiché en haut des fiches d'un jeu, demandé par les maquettes des fiches
-- ("Data based on the closed beta test (CBT2). It will be updated with each new test or release.").
-- Il dépend du jeu (sa version, ses phases de test), pas de la fiche : il est donc stocké dans games.
-- Facultatif : sans texte, le front n'affiche pas l'encadré.
ALTER TABLE games ADD COLUMN notice VARCHAR(500);
