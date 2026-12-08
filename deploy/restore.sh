#!/usr/bin/env bash
# Restaure les deux bases depuis une sauvegarde de backup.sh.
#   ./deploy/restore.sh ~/backups/gamebase-….pgdump ~/backups/gamebase-….mongo.gz
# ATTENTION : remplace les données actuelles. Le site est coupé pendant la restauration.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ "$#" -ne 2 ]; then
  echo "Utilisation : $0 <fichier.pgdump> <fichier.mongo.gz>" >&2
  exit 1
fi
PG_FILE="$1"
MONGO_FILE="$2"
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
# Une seule transaction : en cas d'erreur, rien n'est changé
dc exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --single-transaction --exit-on-error' < "$PG_FILE"

echo "3/4 MongoDB…"
# --drop : chaque collection est vidée avant d'être remplie
dc exec -T mongo sh -c 'mongorestore --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --nsInclude "$MONGO_INITDB_DATABASE.*" --drop --archive --gzip' < "$MONGO_FILE"

echo "4/4 Redémarrage…"
dc up -d --wait

echo "Restauration terminée. Vérifications à faire : voir docs/deploiement.md (« Restaurer une sauvegarde »)."
