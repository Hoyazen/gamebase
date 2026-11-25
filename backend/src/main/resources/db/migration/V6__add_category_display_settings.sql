-- V6 : réglages d'affichage des pages de liste, demandés par les maquettes Artefacts, Epiphanies
-- et Catalysts. Ils sont en base, et pas dans le code du front : ajouter un jeu doit être
-- une affaire de données, sans toucher au code.

-- Forme des cartes de la liste :
--   card    : carte verticale, image recadrée (armes, personnages)
--   contain : carte verticale, image entière sur fond uni (epiphanies)
--   tile    : carte horizontale, image à gauche et texte à droite (artefacts, catalysts)
-- NOT NULL DEFAULT 'card' : les catégories déjà en base reçoivent 'card'.
ALTER TABLE categories ADD COLUMN card_style VARCHAR(20) NOT NULL DEFAULT 'card';
ALTER TABLE categories ADD CONSTRAINT chk_categories_card_style
    CHECK (card_style IN ('card', 'contain', 'tile'));

-- Les fiches de la catégorie ont-elles une page détaillée ?
-- false pour les catalysts : leurs cartes ne sont pas des liens (pas de fiche, donc pas de 404).
ALTER TABLE categories ADD COLUMN has_details BOOLEAN NOT NULL DEFAULT TRUE;
