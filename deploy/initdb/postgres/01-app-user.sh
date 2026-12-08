#!/bin/sh
# Compte PostgreSQL du back, à moindre privilège (lancé une seule fois, volume vide).
# Propriétaire de la base gamebase seulement : une injection SQL n'aurait pas tous les droits.
# Pas de "set -u" : l'image peut lire ce script avec "source" dans le sien.
set -e

# Valeurs passées en variables psql, échappées par psql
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
