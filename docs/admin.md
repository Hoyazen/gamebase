# Comptes administrateurs

## Principe
Aucune route de l'API ne donne le rôle ADMIN, et aucun compte admin n'est créé au démarrage.
On crée un compte normal sur le site, puis on le passe en ADMIN avec un script SQL lancé sur le serveur : il faut déjà avoir accès à la base.
Le mot de passe est choisi à l'inscription et hashé par l'application : il n'apparaît jamais dans un fichier ni une commande.

## Un compte ADMIN dédié
Utiliser un compte réservé à l'administration, distinct du compte personnel :
- une autre adresse email (un alias `prenom+admin@…` suffit) ;
- un mot de passe long et unique ;
- on se connecte, on administre, on se déconnecte.

C'est la recommandation de la CNIL pour les comptes à privilèges : si le compte de tous les jours est compromis, l'attaquant n'a pas les droits d'admin.

## Passer un compte en ADMIN
Commandes Git Bash, depuis la racine du projet, conteneurs démarrés.

1. Créer le compte sur le site (`/login?tab=signup`).
2. Charger les variables du `.env` :
   ```bash
   set -a; source .env; set +a
   ```
3. Lancer le script avec l'email du compte :
   ```bash
   docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
     -v ON_ERROR_STOP=1 -v email="prenom+admin@exemple.fr" < backend/scripts/promote-admin.sql
   ```
   Résultat attendu : une ligne avec `ADMIN`, puis `UPDATE 1`. `UPDATE 0` : aucun compte n'a cet email.
4. Se reconnecter : l'ancien token est refusé, le nouveau porte le rôle ADMIN.
5. Le lien « Admin » apparaît dans « My account ».

## Retirer le rôle ADMIN
```bash
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -v ON_ERROR_STOP=1 -v email="prenom+admin@exemple.fr" < backend/scripts/demote-admin.sql
```
Le compte redevient USER et son token est refusé tout de suite.

## Voir les comptes ADMIN
```bash
docker compose exec postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -c "SELECT id, username, email, created_at FROM users WHERE role = 'ADMIN';"
```
À vérifier de temps en temps : un compte ADMIN qui ne sert plus repasse en USER.

## Journal des modifications
Chaque création, modification ou suppression de fiche va dans `audit_events` (section « Recent changes » de `/admin`).
Les événements de plus d'un an sont supprimés chaque nuit, comme annoncé dans la Privacy Policy.
- Heure réglée par `gamebase.audit.purge-cron` dans `application.properties` (par défaut 3 h UTC).
- Chaque passage écrit une ligne dans les logs, même sans rien supprimer :
  `Audit purge: 2 event(s) older than 2025-11-30T03:00:00Z deleted`.
- Si le back était arrêté, la purge suivante rattrape tout.

## Cohérence entre PostgreSQL et MongoDB
Une fiche = une ligne `entries` + un document `entry_details`. La section « Data consistency » de `/admin` compare les deux bases à chaque ouverture :
- **Orphan documents** : un document sans fiche. Une suppression ou une compensation MongoDB a échoué (le log `ERROR` du back donne la fiche). Deux corrections :
  - recréer la fiche avec le même slug dans la même catégorie : le document est réutilisé et remplacé ;
  - ou supprimer le document, avec les trois valeurs affichées sur `/admin` :
    ```bash
    set -a; source .env; set +a
    docker compose exec mongo mongosh -u "$MONGO_USER" -p "$MONGO_PASSWORD" --authenticationDatabase admin \
      "$MONGO_DB" --quiet --eval 'db.entry_details.deleteOne({ game: "silver-palace", category: "weapons", slug: "ghost-blade" })'
    ```
    Attendu : `deletedCount: 1`. `0` : vérifier les trois valeurs.
- **Entries without a MongoDB document** : souvent normal (catalysts, armes sans détail). Chaque fiche mène à sa page de modification.

Le contrôle ne corrige rien tout seul : supprimer des données reste une décision de l'admin.

## En production
Même procédure, tapée à la main sur le serveur, jamais dans un script de démarrage ou de déploiement.
Les commandes passent par `docker-compose.prod.yml` et lisent les variables dans le conteneur : voir `docs/deploiement.md`, section « Premier compte ADMIN ». Pour retirer le rôle, même commande avec `demote-admin.sql`.
