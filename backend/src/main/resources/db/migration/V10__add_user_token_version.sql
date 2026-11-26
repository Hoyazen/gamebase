-- V10 : préparation des comptes utilisateurs (étape 3).

-- Version des tokens d'un compte. Elle est recopiée dans chaque JWT (champ "ver") et comparée
-- à chaque requête : l'augmenter (changement de mot de passe, suppression du compte)
-- rend tous les anciens tokens du compte invalides d'un coup.
-- DEFAULT 0 : les comptes déjà en base reçoivent une valeur, sinon le NOT NULL échouerait.
ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD CONSTRAINT chk_users_token_version CHECK (token_version >= 0);

-- Le service enregistre l'email en minuscules. La base le vérifie aussi (défense en profondeur) :
-- même une erreur du code ne peut pas créer "Bob@mail.com" à côté de "bob@mail.com".
ALTER TABLE users ADD CONSTRAINT chk_users_email_lowercase CHECK (email = lower(email));

-- "Bob" et "bob" ne peuvent pas coexister (usurpation d'un pseudo).
-- Une contrainte UNIQUE n'accepte qu'une liste de colonnes, pas une expression comme lower(username) :
-- c'est donc un index unique, nommé avec le préfixe uq_ puisqu'il sert de règle d'unicité.
CREATE UNIQUE INDEX uq_users_username_lower ON users (lower(username));
