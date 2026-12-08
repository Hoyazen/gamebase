-- Recopiée dans chaque JWT : l'augmenter invalide d'un coup tous les anciens tokens du compte.
ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD CONSTRAINT chk_users_token_version CHECK (token_version >= 0);

-- Le service met déjà l'email en minuscules ; la base le garantit même si le code se trompe.
ALTER TABLE users ADD CONSTRAINT chk_users_email_lowercase CHECK (email = lower(email));

-- Empêche "Bob" à côté de "bob". Un UNIQUE n'accepte pas d'expression, d'où l'index unique.
CREATE UNIQUE INDEX uq_users_username_lower ON users (lower(username));
