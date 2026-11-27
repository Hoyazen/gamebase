-- Retire le rôle ADMIN d'un compte (il redevient USER). Procédure complète : docs/admin.md.
-- Même fonctionnement que promote-admin.sql : l'email est donné avec -v email="..." .

UPDATE users
SET role = 'USER',
    -- Le token ADMIN encore dans le navigateur est refusé tout de suite
    token_version = token_version + 1
WHERE email = lower(:'email')
  AND role = 'ADMIN'
-- "UPDATE 0" : aucun compte ADMIN avec cet email, rien n'a changé.
RETURNING id, username, role;
