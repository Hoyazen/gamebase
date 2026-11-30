#!/bin/sh
# Compte PostgreSQL de l'application, à moindre privilège (étape 5d).
#
# L'image officielle lance les scripts de /docker-entrypoint-initdb.d UNE SEULE FOIS, au premier démarrage,
# quand le volume des données est vide. Elle a déjà créé la base ($POSTGRES_DB) et un super-utilisateur
# ($POSTGRES_USER), qui a tous les droits sur tout le serveur PostgreSQL. Le back ne doit pas l'utiliser :
# une faille dans l'application (injection SQL…) donnerait alors tous les droits.
#
# Ce script crée $APP_DB_USER, le compte utilisé par le back :
#   - propriétaire de la base gamebase seulement : il peut créer et modifier les tables (Flyway) et lire
#     et écrire les données, mais pas créer d'autres bases ni d'autres comptes, ni lire les autres bases ;
#   - pas super-utilisateur (valeur par défaut de CREATE ROLE).
# Le super-utilisateur reste pour l'administration à la main (promote-admin.sql, sauvegardes).
# set -e : le script s'arrête à la première erreur (et le premier démarrage échoue, visible dans les logs).
# Pas de "set -u" : si le fichier n'est pas exécutable, l'image le lit avec "source" dans son propre
# script, et "-u" s'appliquerait aussi à la suite de celui-ci.
set -e

# Les valeurs sont passées à psql comme variables (-v), puis utilisées avec :"nom" (identifiant)
# et :'nom' (texte) : psql les échappe, rien n'est collé dans le SQL.
# <<'EOSQL' (avec apostrophes) : le shell ne modifie pas le texte du SQL.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v app_user="$APP_DB_USER" -v app_password="$APP_DB_PASSWORD" -v db_name="$POSTGRES_DB" <<'EOSQL'
CREATE ROLE :"app_user" LOGIN PASSWORD :'app_password';
-- Propriétaire de la base : depuis PostgreSQL 15, le schéma public appartient au propriétaire de la base,
-- qui peut donc y créer les tables de Flyway.
ALTER DATABASE :"db_name" OWNER TO :"app_user";
-- Par défaut, tout compte peut se connecter à toute base : on retire ce droit (le propriétaire garde le sien)
REVOKE ALL ON DATABASE :"db_name" FROM PUBLIC;
EOSQL

echo "Compte de l'application $APP_DB_USER créé (propriétaire de $POSTGRES_DB)."
