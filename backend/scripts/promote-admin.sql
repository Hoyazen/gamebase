-- Passe un compte EXISTANT en ADMIN. Procédure complète : docs/admin.md.
--
-- Il n'existe volontairement aucune route de l'API pour changer un rôle : pour devenir ADMIN,
-- il faut déjà avoir accès à la base, donc au serveur.
--
-- :'email' est une variable psql, donnée dans la commande avec -v email="..." .
-- psql la remplace par une valeur texte entre apostrophes, en échappant les caractères spéciaux :
-- ce n'est pas du SQL construit par concaténation.

-- lower() : les emails sont enregistrés en minuscules (chk_users_email_lowercase)
UPDATE users
SET role = 'ADMIN',
    -- Les tokens déjà émis pour ce compte sont refusés : il faut se reconnecter
    -- pour recevoir un token avec le rôle ADMIN
    token_version = token_version + 1
WHERE email = lower(:'email')
-- Affiche le compte modifié. "UPDATE 0" : aucun compte avec cet email, rien n'a changé.
RETURNING id, username, role;
