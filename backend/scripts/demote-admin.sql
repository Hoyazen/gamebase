-- Repasse un compte en USER. Procédure : docs/admin.md.

UPDATE users
SET role = 'USER',
    -- le token ADMIN encore dans le navigateur est refusé tout de suite
    token_version = token_version + 1
WHERE email = lower(:'email')
  AND role = 'ADMIN'
-- "UPDATE 0" : aucun ADMIN avec cet email
RETURNING id, username, role;
