#!/usr/bin/env bash
# Déploiement d'une version de Gamebase sur le serveur (étape 5f).
#
# Utilisation (sur le serveur, utilisateur deploy, dans ~/gamebase) :
#   ./deploy/deploy.sh v1.0.0
# Retour arrière : relancer avec le tag précédent (affiché à la fin), par exemple ./deploy/deploy.sh v0.9.0
#
# On déploie toujours un TAG Git (une version nommée, dont la CI est verte), jamais "ce qu'il y a sur main" :
# on sait exactement ce qui tourne en production, et on peut revenir à la version d'avant.
#
# Étapes :
#   1. vérifications : un tag donné, .env.prod présent et protégé, aucune modification locale, tag connu ;
#   2. sauvegarde des bases (si le site tourne déjà) : une migration Flyway ratée se rattrape ;
#   3. passage du code sur le tag ;
#   4. construction des images (avec les dernières versions des images de base : correctifs de sécurité)
#      et mise à jour des images des bases (postgres:17, mongo:8 : correctifs de la même version majeure) ;
#   5. redémarrage des conteneurs modifiés, et attente des healthchecks (bases, puis back, puis Caddy).
# Chaque déploiement est écrit dans ~/deploy.log (date, version d'avant, version déployée, résultat).

# Tout le script est dans une fonction, appelée à la dernière ligne. Bash lit alors TOUT le fichier avant
# d'exécuter quoi que ce soit. Sans ça, l'étape 3 (git checkout) remplacerait ce fichier pendant qu'il
# s'exécute, et bash continuerait à lire la NOUVELLE version au milieu : comportement imprévisible.
main() {
  # -e : arrêt à la première erreur ; -u : variable inconnue = erreur ; pipefail : erreur dans un "|"
  set -euo pipefail

  # Racine du projet (le dossier au-dessus de deploy/), d'où que le script soit lancé
  cd "$(dirname "$0")/.."

  # tag, log et previous (plus bas) ne sont pas "local" : le trap EXIT les lit après la fin de main(),
  # quand les variables locales de la fonction n'existent plus.
  tag="${1:-}"
  log="$HOME/deploy.log"

  if [ -z "$tag" ]; then
    echo "Utilisation : $0 <tag>     (exemple : $0 v1.0.0)" >&2
    echo "Tags disponibles :" >&2
    git tag --list 'v*' --sort=-creatordate | head -n 5 >&2
    exit 1
  fi

  # Le site ne se lance pas en root : l'utilisateur deploy suffit (il est dans le groupe docker)
  if [ "$(id -u)" -eq 0 ]; then
    echo "Ne pas lancer ce script en root : se connecter avec l'utilisateur deploy." >&2
    exit 1
  fi

  # Les secrets de production doivent exister, et n'être lisibles que par leur propriétaire (600)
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

  # Aucune modification locale : le code de production doit être EXACTEMENT celui du tag.
  # (Une correction faite à la main sur le serveur serait perdue au prochain déploiement, et personne
  # ne saurait qu'elle existait.)
  if ! git diff --quiet || ! git diff --cached --quiet; then
    echo "Des fichiers suivis par Git ont été modifiés sur le serveur :" >&2
    git status --short >&2
    echo "Annuler ces modifications (git restore .) ou les faire passer par le dépôt, puis relancer." >&2
    exit 1
  fi

  echo "1/5 Récupération des versions depuis GitHub…"
  git fetch --tags --quiet origin
  # "^{commit}" : le tag doit désigner un commit existant
  if ! git rev-parse --quiet --verify "refs/tags/$tag^{commit}" > /dev/null; then
    echo "Tag inconnu : $tag. Les 5 derniers :" >&2
    git tag --list 'v*' --sort=-creatordate | head -n 5 >&2
    exit 1
  fi

  # Version actuelle (pour le retour arrière) : le tag exact s'il y en a un, sinon le commit
  previous="$(git describe --tags --exact-match 2>/dev/null || git rev-parse --short HEAD)"

  # À partir d'ici, si le script s'arrête sur une erreur : une ligne ECHEC dans le journal, et la commande
  # de retour arrière. "EXIT" : exécuté une seule fois, à la sortie du script ; $? = son code de sortie.
  # (Un "trap … ERR" se déclenchait une fois par niveau de fonction : message en double, vu en test.)
  trap 'code=$?; if [ "$code" -ne 0 ]; then
          echo "$(date -u +%FT%TZ) ECHEC $previous -> $tag" >> "$log";
          echo "Le déploiement a échoué. Revenir à la version précédente : ./deploy/deploy.sh $previous" >&2;
        fi' EXIT

  echo "2/5 Sauvegarde des bases…"
  # Au tout premier déploiement, les bases n'existent pas encore : rien à sauvegarder
  # (Liste gardée dans une variable : avec "dc ps | grep -q", grep peut s'arrêter avant la fin de la
  # liste, et pipefail prendrait l'erreur de dc qui en résulte pour un échec.)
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
  # --pull : télécharge la dernière version des images de base (temurin, node, caddy)
  dc build --pull
  # --ignore-buildable : seulement les images téléchargées (postgres, mongo), pas celles qu'on construit
  dc pull --quiet --ignore-buildable

  echo "5/5 Redémarrage et attente des healthchecks…"
  # --wait : rend la main quand tous les conteneurs sont "healthy" (ou en erreur, ce qui arrête le script)
  # --remove-orphans : supprime un conteneur d'un service retiré du fichier
  dc up -d --wait --remove-orphans
  dc ps

  echo "$(date -u +%FT%TZ) OK $previous -> $tag" >> "$log"
  echo
  echo "Version $tag déployée."
  echo "Retour arrière si besoin : ./deploy/deploy.sh $previous"
}

# Toutes les commandes Docker de production : même fichier, mêmes variables
dc() { docker compose -f docker-compose.prod.yml --env-file .env.prod "$@"; }

main "$@"
