# Jeu d'essai

## Données d'essai Silver Palace

Les données de la maquette sont dans `backend/src/main/resources/db/seed/silver-palace.json` : le jeu, 5 catégories et 110 fiches (13 personnages, 38 armes, 12 artefacts, 30 epiphanies, 17 catalysts), dont 4 avec leur détail MongoDB (Cinderella, The Bloodbath Mystery, City Grime Alliance, Bloodline Feud).

Elles sont chargées par `DevDataSeeder`, **seulement en profil `dev`**, à chaque démarrage. Le chargement est relançable : chaque élément est créé s'il n'existe pas, mis à jour sinon (recherche par slug). Rien n'est supprimé.

Pour (re)charger les données, depuis `backend/` :
```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

| # | Test | Données en entrée | Résultat attendu | Résultat obtenu |
|---|---|---|---|---|
| 1 | Relancer le jeu d'essai ne crée pas de doublons (`DevDataSeederTest`) | Fichier `test-seed-game.json` chargé deux fois | Toujours 1 jeu, 2 catégories, 3 fiches, 1 document MongoDB, mêmes ids | ✅ |
| 2 | Un fichier modifié met à jour au lieu de dupliquer | `test-seed-game.json` puis `test-seed-game-v2.json` (description, nom, détail et ordre changés) | Valeurs mises à jour, mêmes ids, toujours 1 document MongoDB | ✅ |
| 3 | Le fichier Silver Palace est valide | `silver-palace.json` | 5 catégories dans l'ordre de la maquette, 13/38/12/30/17 fiches, slugs valides et uniques | ✅ |
| 4 | Deux démarrages réels en profil dev | Application lancée deux fois | 1 jeu, 5 catégories, 110 fiches (mêmes ids 251-360), 4 documents MongoDB après chaque lancement | ✅ |
| 5 | Sans profil dev, rien n'est chargé | `./mvnw test` sur une base vide | Base toujours vide après les tests | ✅ 0 jeu, 0 document |

## Contraintes de la base PostgreSQL (migration V1)

Ces tests vérifient que la base elle-même refuse les données incohérentes, même si une erreur passait le contrôle du back.
Ils sont lancés dans une transaction annulée à la fin (`ROLLBACK`) : la base reste vide après les tests.

Date : 25/11/2026, PostgreSQL 17.

| # | Test | Données en entrée | Résultat attendu | Résultat obtenu |
|---|---|---|---|---|
| 1 | Un slug n'est unique que dans sa catégorie (`uq_entries_category_slug`) | Jeu `silver-palace` avec les catégories `weapons` et `characters`, puis une fiche de slug `test` dans chacune des deux catégories | Les deux fiches sont acceptées | ✅ `INSERT 0 2` : les deux fiches `weapons/test` et `characters/test` sont créées |
| 2 | Un compte doit avoir un mot de passe ou un compte Discord (`chk_users_login_method`) | Utilisateur `email = a@b.c`, `username = test`, sans `password_hash` ni `discord_id` | Insertion refusée | ✅ `ERROR: new row for relation "users" violates check constraint "chk_users_login_method"` |
| 3 | Un jeu qui a encore des catégories ne peut pas être supprimé (`fk_categories_game`, `ON DELETE RESTRICT`) | `DELETE` du jeu `silver-palace`, qui a 2 catégories | Suppression refusée | ✅ `ERROR: update or delete on table "games" violates foreign key constraint "fk_categories_game" on table "categories"` |

### Script pour relancer les tests

Depuis la racine du projet, avec les bases Docker démarrées :

```bash
docker exec -i gamebase-postgres psql -U gamebase -d gamebase <<'SQL'
BEGIN;
INSERT INTO games (slug, name) VALUES ('silver-palace', 'Silver Palace');
INSERT INTO categories (game_id, slug, name) SELECT id, 'weapons', 'Weapons' FROM games;
INSERT INTO categories (game_id, slug, name) SELECT id, 'characters', 'Characters' FROM games;

-- Test 1 : même slug dans deux catégories différentes -> accepté
INSERT INTO entries (category_id, slug, name) SELECT id, 'test', 'Test' FROM categories;
SELECT c.slug AS category, e.slug FROM entries e JOIN categories c ON c.id = e.category_id;

-- Test 2 : utilisateur sans mot de passe ni Discord -> refusé
SAVEPOINT avant_test_2;
INSERT INTO users (email, username) VALUES ('a@b.c', 'test');
ROLLBACK TO avant_test_2;

-- Test 3 : suppression d'un jeu qui a des catégories -> refusée
DELETE FROM games WHERE slug = 'silver-palace';

ROLLBACK;
SQL
```

Le `SAVEPOINT` est nécessaire : après une erreur, PostgreSQL bloque la transaction. `ROLLBACK TO` revient au point de sauvegarde pour pouvoir lancer le test suivant.
