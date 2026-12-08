# Jeu d'essai : résultats obtenus

Date : 04/12/2026. Environnement : développement sur mon PC (Docker : PostgreSQL 17 et MongoDB 8 ; back Spring Boot en profil `dev` ; front Vite sur http://localhost:5173).
Les captures sont dans `docs/dossier/images/jeu-essai/`.

> Les messages entre guillemets sont à vérifier sur les captures et à recopier mot pour mot s'ils diffèrent.

## 1. Jeu d'essai fonctionnel : création d'une fiche par l'administrateur (de bout en bout)

Fonctionnalité la plus représentative du projet : elle traverse toutes les couches (front React, Spring Security, contrôleur, service, PostgreSQL avec l'audit dans la même transaction, puis MongoDB).
Les actions sont faites depuis le site ; le résultat est vérifié sur le site, dans DBeaver (PostgreSQL) et dans MongoDB Compass.

| # | Cas | Données en entrée | Résultat attendu | Résultat obtenu | Écart | Captures |
|---|---|---|---|---|---|---|
| 1 | Création valide | Catégorie Weapons, slug `jeu-essai-weapon`, nom `Jeu d'essai weapon`, rareté 4, image `/images/silver-palace/weapons/bloodbath.webp`, data JSON | Fiche créée (201), message « Entry created. », fiche visible sur le site, ligne dans `entries`, ligne `CREATE` dans `audit_events`, document dans `entry_details` | Message « Entry created. », fiche affichée sur le site ; ligne `jeu-essai-weapon` (id 3977, rareté 4) dans `entries` ; ligne `CREATE` dans `audit_events` ; document présent dans `entry_details` | Aucun | `myaccount-admin.png`, `new-entry-weapon.png`, `new-entry-created-weapon.png`, `view-entry-weapon.png`, `data-entries.png`, `data-audit-events.png`, `mongo-entry-details.png` |
| 2 | Slug déjà pris | Même catégorie, slug `bloodbath` (existe déjà) | Refus 409, message sous le champ Slug, rien de créé | [À VÉRIFIER : message affiché, par ex. « An entry with this slug already exists… »] ; aucune nouvelle ligne en base | Aucun | `new-entry-slug-error.png` |
| 3 | Slug invalide | Slug `Jeu Essai` (majuscules et espace) | Erreur sous le champ Slug, aucune requête envoyée | « must contain only lowercase letters, digits and hyphens » sous le champ Slug ; rien en base | Aucun | `new-entry-slug-error-maj-space.png` |
| 3b | Rareté invalide | Rareté `0` | Erreur sous le champ Rarity, aucune requête envoyée | « must be a whole number, 1 or more » [À VÉRIFIER] ; rien en base | Aucun | `new-entry-error-rarity.png` |
| 4 | JSON mal formé | data `{"stats": ` (incomplet) | Erreur sous la zone Data, aucune requête envoyée | « Data must be valid JSON (…) » [À VÉRIFIER] ; rien en base | Aucun | `new-entry-error-json.png` |
| 5 | Accès refusé | Compte USER (`jeu-essai@example.com`, créé pour le test) qui ouvre `/admin` | Page 404 : l'espace admin ne révèle pas son existence | Page 404 affichée ; le nouveau compte apparaît dans `users` avec le rôle `USER` et un `password_hash` BCrypt | Aucun | `404-admin-user.png`, `new-user-dbeaver.png` |
| 6 | Suppression | Suppression en deux temps de la fiche du cas 1 | Fiche retirée du site et des deux bases, ligne `DELETE` dans `audit_events` | Fiche absente de la liste ; ligne supprimée de `entries` ; ligne `DELETE` dans `audit_events` ; document supprimé de `entry_details` | Aucun | `delete-entry.png`, `weapon-deleted-list.png`, `deleted-weapon-dbeaver.png` |

## 2. Jeu d'essai de la base PostgreSQL : contraintes

Requêtes exécutées directement dans DBeaver (sans passer par l'application), pour vérifier que la base refuse seule les données incohérentes. Un jeu `jeu-essai-game` avec deux catégories (`weapons`, `characters`) est créé pour le test, puis supprimé.

| # | Test | Données en entrée | Résultat attendu | Résultat obtenu | Écart | Captures |
|---|---|---|---|---|---|---|
| 0 | Préparation | Jeu `jeu-essai-game`, catégories `weapons` et `characters` | 3 lignes ajoutées | Queries 3, Updated Rows 3 ; le `SELECT` affiche les 2 catégories | Aucun | `sql-creation-game-categories.png`, `sql-creation-game-categories-resultat.png` |
| 1 | Même slug dans deux catégories | Slug `test` dans `weapons` et dans `characters` | Accepté | Updated Rows 2 ; le `SELECT` affiche `weapons / test` et `characters / test` | Aucun | `sql-creation-entries.png`, `sql-creation-entries-resultat.png` |
| 2 | Même slug deux fois dans une catégorie | 2e slug `test` dans `weapons` | Refusé | `ERROR: duplicate key value violates unique constraint "uq_entries_category_slug"` | Aucun | `sql-creation-entries-error.png` |
| 3 | Compte sans mot de passe ni Discord | `essai@b.c`, sans `password_hash` ni `discord_id` | Refusé | `ERROR: new row for relation "users" violates check constraint "chk_users_login_method"` | Aucun | `sql-creation-user-error.png` |
| 4 | Rareté à 0 | Fiche `rarete-zero`, `rarity = 0` | Refusé | `ERROR: new row for relation "entries" violates check constraint "chk_entries_rarity"` | Aucun | `sql-creation-entries-rarity-error.png` |
| 5 | Suppression d'un jeu qui a des catégories | `DELETE` du jeu `jeu-essai-game` | Refusé (`ON DELETE RESTRICT`) | `ERROR: update or delete on table "games" violates foreign key constraint "fk_categories_game" on table "categories"` | Aucun | `sql-delete-game-error.png` |
| 6 | Nettoyage | Suppression des fiches, puis des catégories, puis du jeu | Base revenue à l'état initial | `SELECT * FROM games WHERE slug = 'jeu-essai-game'` ne renvoie aucune ligne | Aucun | `sql-delete-all.png`, `sql-delete-all-resultat.png` |

Remarque : les erreurs affichent des `id` (par exemple 3988 ou 1047) réservés par la séquence pour des lignes refusées ; une insertion refusée consomme un numéro, ce qui explique les trous dans les `id`.

## 3. Jeu d'essai MongoDB : contrôle de cohérence

MongoDB n'a ni schéma imposé ni clé étrangère : c'est l'application qui garantit la cohérence avec PostgreSQL. Le contrôle de cohérence de l'espace admin compare les deux bases.

| # | Test | Données en entrée | Résultat attendu | Résultat obtenu | Écart | Captures |
|---|---|---|---|---|---|---|
| 1 | Document sans fiche (orphelin) | Document `{ game: "silver-palace", category: "weapons", slug: "weapon-essai", data: {} }` inséré dans `entry_details` avec Compass | Signalé par le contrôle de cohérence | « Compared 111 entries in PostgreSQL with 23 detail documents in MongoDB. 1 orphan document in MongoDB, without an entry. » : silver-palace / weapons / `weapon-essai` | Aucun | `mongodb-insert-weapon.png`, `mongodb-insert-weapon-resultat.png`, `mongodb-insert-weapon-error-site.png` |
| 2 | Suppression de l'orphelin | Suppression du document dans Compass | Plus aucun orphelin | 22 documents ; « No orphan document: every MongoDB document has its entry. » | Aucun | `mongodb-delete-weapon.png`, `mongodb-delete-weapon-resultat.png`, `mongodb-delete-clean.png` |

Remarque : « 89 entries without a MongoDB document » est normal : une fiche sans détail est valide (catalysts, fiches pas encore détaillées). Le seul vrai problème est un document MongoDB sans fiche, invisible sur le site.

## 4. Lien avec les tests automatiques

Ces cas sont aussi couverts par les tests automatiques du projet (voir `docs/plan-de-tests.md`) : création, conflit de slug, validation, refus d'accès, suppression, compensation MongoDB et contrôle de cohérence.
