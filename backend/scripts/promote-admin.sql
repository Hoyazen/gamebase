-- Passe un compte existant en ADMIN. Procédure : docs/admin.md.
-- Volontairement aucune route d'API pour ça. :'email' est une variable psql, échappée par psql.

-- les emails sont en minuscules en base
UPDATE users
SET role = 'ADMIN',
    -- oblige à se reconnecter pour avoir un token ADMIN
    token_version = token_version + 1
WHERE email = lower(:'email')
-- "UPDATE 0" : aucun compte avec cet email
RETURNING id, username, role;
