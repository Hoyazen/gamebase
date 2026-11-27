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

## En production
Même procédure, lancée sur le serveur. La commande doit être tapée par une personne qui a accès au serveur : elle ne doit jamais être mise dans un script de démarrage ou de déploiement.
