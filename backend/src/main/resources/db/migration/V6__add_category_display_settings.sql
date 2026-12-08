-- Réglages d'affichage des listes, en base pour qu'un nouveau jeu ne demande aucun changement dans le front.

-- card : vertical et recadré, contain : image entière, tile : horizontal
ALTER TABLE categories ADD COLUMN card_style VARCHAR(20) NOT NULL DEFAULT 'card';
ALTER TABLE categories ADD CONSTRAINT chk_categories_card_style
    CHECK (card_style IN ('card', 'contain', 'tile'));

-- false quand les fiches n'ont pas de page : les cartes ne sont alors pas des liens (pas de 404)
ALTER TABLE categories ADD COLUMN has_details BOOLEAN NOT NULL DEFAULT TRUE;
