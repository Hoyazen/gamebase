#!/usr/bin/env bash
# Restauration des deux bases de production depuis une sauvegarde de backup.sh (étape 5e).
#
# Utilisation (racine du projet, pile de production démarrée) :
#   ./deploy/restore.sh ~/backups/gamebase-2026-12-01_0300.pgdump ~/backups/gamebase-2026-12-01_0300.mongo.gz
#
# ATTENTION : les données actuelles sont REMPLACÉES par celles de la sauvegarde (tout ce qui a été écrit
# depuis est perdu). Le script demande donc de taper RESTAURER avant de commencer.
#
# Ce qu'il fait :
#   1. arrête le back et Caddy (plus aucune écriture pendant la restauration, le site est indisponible) ;
#   2. PostgreSQL : supprime puis recrée chaque table de la sauvegarde, en une seule transaction
#      (en cas d'erreur, rien n'est changé) ;
#   3. MongoDB : remplace les collections de la sauvegarde (--drop) ;
#   4. redémarre le back et Caddy, et attend que le back soit "healthy".
# Les comptes des bases (gamebase_app) ne sont pas touchés : ils existent déjà (deploy/initdb/).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ "$#" -ne 2 ]; then
  echo "Utilisation : $0 <fichier.pgdump> <fichier.mongo.gz>" >&2
  exit 1
fi
PG_FILE="$1"
MONGO_FILE="$2"
# Les deux fichiers doivent exister et ne pas être vides
test -s "$PG_FILE" || { echo "Fichier introuvable ou vide : $PG_FILE" >&2; exit 1; }
test -s "$MONGO_FILE" || { echo "Fichier introuvable ou vide : $MONGO_FILE" >&2; exit 1; }

dc() { docker compose -f docker-compose.prod.yml --env-file .env.prod "$@"; }

echo "Les données actuelles vont être REMPLACÉES par :"
echo "  $PG_FILE"
echo "  $MONGO_FILE"
read -r -p "Tape RESTAURER pour continuer : " answer
if [ "$answer" != "RESTAURER" ]; then
  echo "Annulé, rien n'a été modifié."
  exit 1
fi

echo "1/4 Arrêt du back et de Caddy…"
dc stop caddy backend

echo "2/4 PostgreSQL…"
# --clean --if-exists : supprime chaque objet avant de le recréer ; --single-transaction : tout ou rien ;
# --exit-on-error : s'arrête à la première erreur. Les propriétaires d'origine (gamebase_app) sont remis.
# "<" envoie le fichier dans le conteneur par l'entrée standard (-T).
dc exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --single-transaction --exit-on-error' < "$PG_FILE"

echo "3/4 MongoDB…"
# --drop : chaque collection de la sauvegarde est vidée avant d'être remplie ; seule la base gamebase
dc exec -T mongo sh -c 'mongorestore --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --nsInclude "$MONGO_INITDB_DATABASE.*" --drop --archive --gzip' < "$MONGO_FILE"

echo "4/4 Redémarrage…"
# --wait : attend que les healthchecks soient verts (le back a vérifié ses deux bases)
dc up -d --wait

echo "Restauration terminée. Vérifications à faire : voir docs/deploiement.md (« Restaurer une sauvegarde »)."
