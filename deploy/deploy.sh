#!/usr/bin/env bash
# Déploie un tag Git sur le serveur (jamais "ce qu'il y a sur main").
#   ./deploy/deploy.sh v1.0.0
# Retour arrière : relancer avec le tag précédent, affiché à la fin.
# Sauvegarde les bases avant, puis attend les healthchecks. Historique dans ~/deploy.log.

# Tout est dans une fonction : bash lit le fichier en entier avant de commencer,
# sinon le git checkout le remplacerait pendant qu'il tourne.
main() {
  # arrêt à la première erreur, variable inconnue = erreur, erreur dans un "|" = erreur
  set -euo pipefail

  # racine du projet, d'où que le script soit lancé
  cd "$(dirname "$0")/.."

  # pas "local" : le trap EXIT les lit après la fin de main()
  tag="${1:-}"
  log="$HOME/deploy.log"

  if [ -z "$tag" ]; then
    echo "Utilisation : $0 <tag>     (exemple : $0 v1.0.0)" >&2
    echo "Tags disponibles :" >&2
    git tag --list 'v*' --sort=-creatordate | head -n 5 >&2
    exit 1
  fi

  # pas en root : deploy est dans le groupe docker
  if [ "$(id -u)" -eq 0 ]; then
    echo "Ne pas lancer ce script en root : se connecter avec l'utilisateur deploy." >&2
    exit 1
  fi

  # .env.prod doit exister et être en 600
  if [ ! -f .env.prod ]; then
    echo "Fichier .env.prod introuvable (voir docs/deploiement.md, « Le fichier .env.prod »)." >&2
    exit 1
  fi
  local mode
  mode="$(stat -c '%a' .env.prod)"
  if [ "$mode" != "600" ]; then
    echo "Droits de .env.prod : $mode au lieu de 600. Corriger avec : chmod 600 .env.prod" >&2
    exit 1
  fi

  # Le code doit être exactement celui du tag (une retouche à la main serait perdue au prochain déploiement)
  if ! git diff --quiet || ! git diff --cached --quiet; then
    echo "Des fichiers suivis par Git ont été modifiés sur le serveur :" >&2
    git status --short >&2
    echo "Annuler ces modifications (git restore .) ou les faire passer par le dépôt, puis relancer." >&2
    exit 1
  fi

  echo "1/5 Récupération des versions depuis GitHub…"
  git fetch --tags --quiet origin
  if ! git rev-parse --quiet --verify "refs/tags/$tag^{commit}" > /dev/null; then
    echo "Tag inconnu : $tag. Les 5 derniers :" >&2
    git tag --list 'v*' --sort=-creatordate | head -n 5 >&2
    exit 1
  fi

  # pour le retour arrière : le tag s'il y en a un, sinon le commit
  previous="$(git describe --tags --exact-match 2>/dev/null || git rev-parse --short HEAD)"

  # En cas d'échec : ligne ECHEC dans le journal et commande de retour arrière.
  # EXIT plutôt que ERR, qui se déclenchait une fois par niveau de fonction.
  trap 'code=$?; if [ "$code" -ne 0 ]; then
          echo "$(date -u +%FT%TZ) ECHEC $previous -> $tag" >> "$log";
          echo "Le déploiement a échoué. Revenir à la version précédente : ./deploy/deploy.sh $previous" >&2;
        fi' EXIT

  echo "2/5 Sauvegarde des bases…"
  # Premier déploiement : rien à sauvegarder. Liste dans une variable car "grep -q" + pipefail donnait un faux échec.
  local running
  running="$(dc ps --status running --services)"
  if grep -qx postgres <<< "$running"; then
    ./deploy/backup.sh
  else
    echo "    (aucune base en marche : premier déploiement, pas de sauvegarde)"
  fi

  echo "3/5 Passage du code sur $tag (version actuelle : $previous)…"
  git -c advice.detachedHead=false checkout --quiet "$tag"

  echo "4/5 Construction des images et mise à jour des images des bases…"
  # dernières images de base (correctifs de sécurité)
  dc build --pull
  # seulement les images téléchargées (postgres, mongo)
  dc pull --quiet --ignore-buildable

  echo "5/5 Redémarrage et attente des healthchecks…"
  # attend que tout soit healthy ; supprime les conteneurs de services retirés
  dc up -d --wait --remove-orphans
  dc ps

  echo "$(date -u +%FT%TZ) OK $previous -> $tag" >> "$log"
  echo
  echo "Version $tag déployée."
  echo "Retour arrière si besoin : ./deploy/deploy.sh $previous"
}

dc() { docker compose -f docker-compose.prod.yml --env-file .env.prod "$@"; }

main "$@"
