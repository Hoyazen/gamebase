#!/usr/bin/env bash
# Sauvegarde des deux bases de production (étape 5e).
#
# Utilisation (sur le serveur, ou sur mon PC pour tester la pile de production) :
#   ./deploy/backup.sh
# Sur le serveur, lancé chaque nuit par cron (voir docs/deploiement.md).
#
# Crée deux fichiers datés dans ~/backups (ou dans $BACKUP_DIR) :
#   gamebase-AAAA-MM-JJ_HHMM.pgdump      PostgreSQL, format "custom" de pg_dump (compressé, lu par pg_restore)
#   gamebase-AAAA-MM-JJ_HHMM.mongo.gz    MongoDB, archive compressée de mongodump (lue par mongorestore)
# et supprime les sauvegardes de plus de 14 jours (ou $KEEP_DAYS).
#
# Ces fichiers contiennent des DONNÉES PERSONNELLES (emails, hashs des mots de passe, pseudos, favoris) :
# ils sont créés lisibles par moi seul (umask 077 -> droits 600), et le journal ne contient aucun secret.

# -e : arrêt à la première erreur ; -u : erreur si une variable n'existe pas ;
# -o pipefail : une commande qui échoue dans un "|" fait échouer toute la ligne.
set -euo pipefail

# Racine du projet (le dossier au-dessus de deploy/), quel que soit l'endroit d'où le script est lancé
cd "$(dirname "$0")/.."

BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
# Date en UTC, sans ":" (interdit dans un nom de fichier sous Windows, où la copie sera rangée)
STAMP="$(date -u +%Y-%m-%d_%H%M)"
LOG="$BACKUP_DIR/backup.log"

# Tous les fichiers créés par ce script ne seront lisibles que par moi
umask 077
mkdir -p "$BACKUP_DIR"

# Les commandes tournent DANS les conteneurs (docker compose exec) : rien à installer sur le serveur,
# et les bases n'ont pas besoin de port ouvert. -T : pas de terminal, la sortie est envoyée telle quelle
# (binaire) dans le fichier.
dc() { docker compose -f docker-compose.prod.yml --env-file .env.prod "$@"; }

PG_FILE="$BACKUP_DIR/gamebase-$STAMP.pgdump"
MONGO_FILE="$BACKUP_DIR/gamebase-$STAMP.mongo.gz"

# On écrit d'abord dans un fichier ".part" et on ne le renomme qu'à la fin : une sauvegarde
# interrompue ne peut pas être prise pour une sauvegarde complète. En cas d'erreur, "trap" supprime
# les morceaux et écrit l'échec dans le journal.
trap 'rm -f "$PG_FILE.part" "$MONGO_FILE.part"; echo "$(date -u +%FT%TZ) ECHEC de la sauvegarde $STAMP" >> "$LOG"' ERR

# PostgreSQL : le super-utilisateur lit toute la base. Les variables entre apostrophes sont celles
# du conteneur ($POSTGRES_USER…), pas de ma machine : le mot de passe ne passe pas par ce script.
dc exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "$PG_FILE.part"

# MongoDB : seulement la base gamebase (--db), avec le compte root du conteneur
dc exec -T mongo sh -c 'mongodump --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --db "$MONGO_INITDB_DATABASE" --archive --gzip' > "$MONGO_FILE.part"

# Un fichier vide veut dire qu'il y a eu un problème, même sans code d'erreur
test -s "$PG_FILE.part"
test -s "$MONGO_FILE.part"
mv "$PG_FILE.part" "$PG_FILE"
mv "$MONGO_FILE.part" "$MONGO_FILE"

# Rotation : suppression des sauvegardes de plus de KEEP_DAYS jours (seulement nos fichiers)
find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'gamebase-*.pgdump' -o -name 'gamebase-*.mongo.gz' \) \
  -mtime +"$KEEP_DAYS" -delete

echo "$(date -u +%FT%TZ) OK $STAMP pg=$(du -h "$PG_FILE" | cut -f1) mongo=$(du -h "$MONGO_FILE" | cut -f1)" >> "$LOG"
echo "Sauvegarde terminée :"
echo "  $PG_FILE"
echo "  $MONGO_FILE"
