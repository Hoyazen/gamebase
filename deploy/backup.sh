#!/usr/bin/env bash
# Sauvegarde les deux bases de production dans ~/backups (lancé chaque nuit par cron).
# Garde 14 jours. Les fichiers contiennent des données personnelles : droits 600.

# arrêt à la première erreur, variable inconnue = erreur, erreur dans un "|" = erreur
set -euo pipefail

# racine du projet, d'où que le script soit lancé
cd "$(dirname "$0")/.."

BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
# pas de ":", interdit dans un nom de fichier sous Windows
STAMP="$(date -u +%Y-%m-%d_%H%M)"
LOG="$BACKUP_DIR/backup.log"

umask 077
mkdir -p "$BACKUP_DIR"

# Commandes lancées dans les conteneurs : rien à installer, aucun port à ouvrir
dc() { docker compose -f docker-compose.prod.yml --env-file .env.prod "$@"; }

PG_FILE="$BACKUP_DIR/gamebase-$STAMP.pgdump"
MONGO_FILE="$BACKUP_DIR/gamebase-$STAMP.mongo.gz"

# Écrit dans un ".part" renommé à la fin : une sauvegarde coupée ne passe pas pour complète
trap 'rm -f "$PG_FILE.part" "$MONGO_FILE.part"; echo "$(date -u +%FT%TZ) ECHEC de la sauvegarde $STAMP" >> "$LOG"' ERR

# Variables entre apostrophes : celles du conteneur, le mot de passe ne passe pas par ce script
dc exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "$PG_FILE.part"

dc exec -T mongo sh -c 'mongodump --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --db "$MONGO_INITDB_DATABASE" --archive --gzip' > "$MONGO_FILE.part"

# un fichier vide veut dire qu'il y a eu un problème
test -s "$PG_FILE.part"
test -s "$MONGO_FILE.part"
mv "$PG_FILE.part" "$PG_FILE"
mv "$MONGO_FILE.part" "$MONGO_FILE"

find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'gamebase-*.pgdump' -o -name 'gamebase-*.mongo.gz' \) \
  -mtime +"$KEEP_DAYS" -delete

echo "$(date -u +%FT%TZ) OK $STAMP pg=$(du -h "$PG_FILE" | cut -f1) mongo=$(du -h "$MONGO_FILE" | cut -f1)" >> "$LOG"
echo "Sauvegarde terminée :"
echo "  $PG_FILE"
echo "  $MONGO_FILE"
