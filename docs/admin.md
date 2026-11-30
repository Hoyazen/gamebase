# Comptes administrateurs

## Principe
Il n'existe **aucune route de l'API** pour devenir ADMIN, et aucun compte admin n'est créé au démarrage.
On crée d'abord un compte normal sur le site, puis on le passe en ADMIN avec un script SQL lancé sur le serveur.
Pour donner ce rôle, il faut donc déjà avoir accès à la base : un bug ou un réglage oublié dans l'application ne peut pas donner les droits d'administration.

Le mot de passe du compte est choisi dans le formulaire d'inscription et hashé par l'application (BCrypt) : il n'est jamais écrit dans un fichier, une commande ou une variable d'environnement.

## Un compte ADMIN dédié
Utiliser un compte **réservé à l'administration**, distinct du compte personnel (celui des favoris) :
- avec une **adresse email différente** (un alias suffit, par exemple `prenom+admin@…` si la messagerie le permet) et un pseudo qui le signale ;
- avec un **mot de passe long et unique**, qui ne sert nulle part ailleurs ;
- utilisé **seulement pour administrer** : on se connecte avec, on fait les modifications, on se déconnecte.

**Pourquoi** : c'est la recommandation de la CNIL pour les comptes à privilèges (Guide de la sécurité des données personnelles : distinguer les comptes d'administration des comptes d'usage courant, mots de passe plus robustes pour les comptes à privilèges). Si le compte de tous les jours est compromis (cookie volé sur un ordinateur partagé, mot de passe deviné), l'attaquant n'obtient pas les droits d'administration. Et le journal des modifications (étape 4b) montre clairement ce qui a été fait en tant qu'admin.

## Passer un compte en ADMIN
Les commandes sont pour **Git Bash**, lancées depuis la **racine du projet**, avec les conteneurs démarrés (`docker compose up -d`).

1. Créer le compte sur le site (`/login?tab=signup`).
2. Charger les variables du `.env` dans le terminal (nom de la base et de l'utilisateur PostgreSQL) :
   ```bash
   set -a; source .env; set +a
   ```
3. Lancer le script avec l'email du compte :
   ```bash
   docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
     -v ON_ERROR_STOP=1 -v email="prenom+admin@exemple.fr" < backend/scripts/promote-admin.sql
   ```
   - Résultat attendu : une ligne avec l'id, le pseudo et `ADMIN`, puis `UPDATE 1`.
   - `UPDATE 0` : aucun compte n'a cet email, rien n'a changé.
   - `-T` : pas de terminal interactif, nécessaire pour lire le script avec `<`.
   - `ON_ERROR_STOP=1` : psql s'arrête à la première erreur (par exemple si `email` est oublié).
4. **Se reconnecter** : le script augmente `token_version`, donc le token déjà dans le navigateur est refusé. La nouvelle connexion donne un token avec le rôle ADMIN.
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
À vérifier régulièrement : un compte ADMIN qui ne sert plus doit être repassé en USER.

## Journal des modifications : conservation d'un an
Chaque création, modification ou suppression de fiche est écrite dans la table `audit_events` (section « Recent changes » de `/admin`).
Les événements de **plus d'un an** sont supprimés automatiquement chaque nuit par le back (`AuditService.purgeOldEvents`). C'est la durée annoncée dans la Privacy Policy (RGPD, limitation de la conservation).
- L'heure se règle dans `backend/src/main/resources/application.properties`, ligne `gamebase.audit.purge-cron` (par défaut `0 0 3 * * *`, chaque nuit à 3 h 00 UTC).
- Chaque passage écrit une ligne dans les logs du back, même quand rien n'est supprimé :
  `Audit purge: 2 event(s) older than 2025-11-30T03:00:00Z deleted`.
- Si le back est arrêté à l'heure prévue, la purge a lieu la nuit suivante : elle supprime tout ce qui a dépassé un an, rien n'est oublié.

## Contrôle de cohérence entre PostgreSQL et MongoDB
Une fiche est une ligne `entries` (PostgreSQL) plus un document `entry_details` (MongoDB). La section **« Data consistency »** de `/admin` compare les deux bases à chaque ouverture de la page (`GET /api/admin/consistency`) :
- **Orphan documents** : un document MongoDB sans fiche. Il est invisible sur le site, mais c'est une vraie incohérence : une suppression MongoDB ou une compensation a échoué (le log `ERROR` du back donne alors la fiche). Deux corrections possibles :
  - **recréer la fiche** avec le même slug, dans la même catégorie, depuis l'admin : le document existant est réutilisé, et son contenu est remplacé par celui du formulaire ;
  - **supprimer le document** dans MongoDB (Git Bash, racine du projet, conteneurs démarrés), en remplaçant les trois valeurs par celles affichées sur `/admin` :
    ```bash
    set -a; source .env; set +a
    docker compose exec mongo mongosh -u "$MONGO_USER" -p "$MONGO_PASSWORD" --authenticationDatabase admin \
      "$MONGO_DB" --quiet --eval 'db.entry_details.deleteOne({ game: "silver-palace", category: "weapons", slug: "ghost-blade" })'
    ```
    Résultat attendu : `{ acknowledged: true, deletedCount: 1 }`. `deletedCount: 0` : aucun document ne correspond, vérifier les trois valeurs.
- **Entries without a MongoDB document** : une fiche sans document. C'est souvent **normal** : une fiche qui n'a que les champs communs (les catalysts, beaucoup d'armes du jeu d'essai) est affichée avec un détail vide. La liste est repliée ; chaque fiche mène à sa page de modification pour ajouter son détail.

Le contrôle ne corrige rien tout seul : supprimer des données doit rester une décision de l'admin.

## En production
Même procédure, lancée sur le serveur. La commande doit être tapée par une personne qui a accès au serveur : elle ne doit jamais être mise dans un script de démarrage ou de déploiement.
En production, les commandes passent par `docker-compose.prod.yml` et `.env.prod`, et lisent le nom de la base et de l'utilisateur **dans le conteneur** (rien à charger avec `source`). Commande exacte : `docs/deploiement.md`, section 16 « Premier compte ADMIN ». Pour retirer le rôle, même commande avec `demote-admin.sql`.
