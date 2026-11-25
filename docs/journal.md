# Journal de projet

## Étape 1 : bases de données, squelette du back et API de lecture (terminée)

### Docker : PostgreSQL et MongoDB
- `docker-compose.yml` lance deux conteneurs : **PostgreSQL 17** (données relationnelles : jeux, fiches, utilisateurs, favoris, tier lists) et **MongoDB 8** (fiches détaillées, dont la forme change selon le jeu).
- Chaque base garde ses données dans un **volume nommé**, pour qu'elles survivent à l'arrêt des conteneurs.
- Les ports ne sont ouverts que sur `127.0.0.1` : les bases sont accessibles depuis mon poste, pas depuis le réseau.
- Les identifiants sont lus dans un fichier `.env`, jamais commité. Le dépôt contient seulement `.env.example`, un modèle sans vrais mots de passe.
- **Pourquoi Docker :** tout le monde (moi, la CI, le jury) lance exactement les mêmes versions des bases avec une seule commande, sans rien installer sur la machine.

### Squelette Spring Boot (`backend/`)
- Projet Maven en **Java 21** avec les dépendances prévues : API REST (webmvc), JPA + driver PostgreSQL, Flyway, MongoDB, Bean Validation, et les outils de test (JUnit 5, Mockito).
- `application.properties` lit le même `.env` que Docker grâce à `spring.config.import`. Il n'y a donc aucun mot de passe dans le code, et un seul fichier à remplir.
- `spring.jpa.hibernate.ddl-auto=validate` : Hibernate ne crée jamais les tables. C'est **Flyway** qui s'en charge, avec des scripts SQL versionnés, ce qui garde un historique clair des changements de la base.
- `spring.jpa.open-in-view=false` : les requêtes à la base restent dans les services, ce qui respecte les couches controller → service → repository.
- Un premier test (`GamebaseApplicationTests`) vérifie que l'application démarre et se connecte aux deux bases.
- Spring Security n'est pas encore ajouté : sans configuration, il bloque toutes les routes. Il arrivera avec sa configuration à l'étape des comptes.
- **Maven Wrapper** (`mvnw`, `mvnw.cmd`) : il télécharge automatiquement la bonne version de Maven (3.9.16). Le projet se construit de la même façon sur n'importe quel poste et dans GitHub Actions, même si Maven n'y est pas installé.

### Passage de Spring Boot 3.5 à Spring Boot 4.2
**Pourquoi :** la branche 3.5 ne reçoit plus de mises à jour gratuites depuis mi-2026, y compris les correctifs de sécurité. La version 4.2.0 est la dernière version stable. Comme le projet n'en était qu'au squelette, la migration ne coûtait presque rien. Plus tard, elle aurait demandé de modifier beaucoup de code.

**Ce qui change par rapport à la 3.x pour ce projet :**
1. **Spring Boot est découpé en modules.** Chaque technologie a son propre starter, y compris pour les tests. Ajouter une librairie ne suffit plus pour qu'elle soit configurée automatiquement. Par exemple, avec `flyway-core` seul, Flyway ne se lancerait pas, et sans erreur. Il faut `spring-boot-starter-flyway`. De même, `spring-boot-starter-web` s'appelle maintenant `spring-boot-starter-webmvc`.
2. **Certaines propriétés changent de nom.** La connexion à MongoDB se règle avec `spring.mongodb.*` au lieu de `spring.data.mongodb.*`, qui est déprécié.
3. **Les tests.** `@MockBean` n'existe plus : on utilise `@MockitoBean`. Les tests de controllers avec `@WebMvcTest` demandent le starter `spring-boot-starter-webmvc-test`.
4. **Jackson 3**, qui convertit les objets Java en JSON. Son package devient `tools.jackson`. Les annotations comme `@JsonProperty` gardent leur ancien package, donc les DTO simples ne changent presque pas.
5. **Spring Security 7.** La configuration s'écrit uniquement avec des lambdas (`http.authorizeHttpRequests(auth -> ...)`). Les anciennes écritures avec `.and()` ne fonctionnent plus.

Les annotations JPA (`jakarta.persistence`), `@RestController` et Bean Validation ne changent pas.

### Migration Flyway V1 : les 7 tables
- `V1__create_tables.sql` crée `games`, `categories`, `entries`, `users`, `favorites`, `tier_lists` et `tier_list_items`.
- **Le slug d'une fiche n'est unique que dans sa catégorie** (`uq_entries_category_slug`). Une arme et un personnage peuvent donc porter le même slug. C'est pourquoi la catégorie fait partie de l'URL de l'API (`/api/games/{game}/{category}/{slug}`) et des documents MongoDB.
- **ON DELETE RESTRICT** entre jeu, catégories, fiches et tier lists : une seule erreur d'admin ne peut pas effacer tout un jeu en cascade. **ON DELETE CASCADE** pour les favoris et les éléments de tier list, qui n'ont pas de sens sans leur utilisateur ou leur fiche.
- **CHECK** : rôle limité à USER/ADMIN, tier limité à SSS…D, rareté et position positives, et au moins un moyen de connexion (mot de passe ou Discord) pour chaque compte.
- **Noms explicites pour toutes les contraintes** (`pk_`, `fk_`, `uq_`, `chk_`, `idx_`). Quand une règle est violée, PostgreSQL affiche ce nom dans l'erreur (par exemple `chk_users_login_method`), ce qui dit tout de suite quelle règle a été enfreinte.
- Les tests des contraintes sont décrits dans `jeu-essai.md`.

#### Index sur les clés étrangères
PostgreSQL crée automatiquement un index pour chaque clé primaire et chaque contrainte UNIQUE, **mais pas pour les clés étrangères**. Or une clé étrangère sert dans deux cas :
- les recherches, par exemple « toutes les tier lists du jeu 1 » (`WHERE game_id = 1`) ;
- les suppressions. Quand on supprime une fiche, PostgreSQL doit retrouver ses favoris pour appliquer le `CASCADE`, ou vérifier qu'il n'y a plus de catégories avant d'accepter de supprimer un jeu (`RESTRICT`). Sans index, il doit lire toute la table à chaque fois.

Un index sur plusieurs colonnes `(a, b)` sert aussi pour une recherche sur `a` seul, parce que `a` est en tête, mais pas pour une recherche sur `b` seul. Il suffit donc d'ajouter un index quand la clé étrangère n'est en tête d'aucune clé primaire ni d'aucun UNIQUE :

| Clé étrangère | Index utilisé |
|---|---|
| `categories.game_id` | `uq_categories_game_slug` (game_id en tête) |
| `entries.category_id` | `uq_entries_category_slug` (category_id en tête) |
| `favorites.user_id` | `pk_favorites` (user_id en tête) |
| `favorites.entry_id` | `idx_favorites_entry` (index ajouté) |
| `tier_lists.game_id` | `idx_tier_lists_game` (index ajouté) |
| `tier_list_items.tier_list_id` | `uq_tier_list_items_list_entry` (tier_list_id en tête) |
| `tier_list_items.entry_id` | `idx_tier_list_items_entry` (index ajouté) |

Résultat : chaque clé étrangère a un index utilisable, et on n'a créé que les 3 index vraiment nécessaires. Un index en trop ralentit les écritures et prend de la place.

### Migration Flyway V2 : descriptions et ordre des catégories
La maquette de la page d'un jeu affiche des éléments que V1 ne prévoyait pas : une description sous le logo du jeu, et pour chaque catégorie une description courte, une image et un ordre précis (Characters avant Weapons, ce qui n'est pas l'ordre alphabétique). `V2__add_descriptions_and_category_order.sql` ajoute `games.description`, `categories.description`, `categories.image` et `categories.position`.

**Pourquoi une V2 au lieu de modifier V1 :**
- **Flyway ne réexécute jamais une migration déjà appliquée.** Il garde dans `flyway_schema_history` une somme de contrôle (checksum) de chaque fichier. Si V1 était modifiée, Flyway verrait que le fichier ne correspond plus à ce qui a été exécuté et **refuserait de démarrer** (`checksum mismatch`), pour éviter que la base et le code divergent sans que personne ne s'en rende compte.
- **V1 était déjà commitée.** Toute autre copie du projet (un autre poste, la CI, plus tard la production) peut déjà l'avoir appliquée. Une V2 est appliquée partout de la même façon, sans perdre de données. Modifier V1 obligerait au contraire à effacer chaque base.
- **L'historique reste lisible** : chaque fichier raconte une évolution de la base, dans l'ordre, comme les commits Git.
- Avant le commit, on avait pu modifier V1 (index, noms des contraintes), parce que seule ma base locale l'avait appliquée et qu'on pouvait la remettre à zéro. Une fois le fichier partagé, la règle est : **on ne modifie plus une migration, on en ajoute une.**

**Choix de la colonne position :**
- `INTEGER NOT NULL DEFAULT 0` : les catégories déjà en base reçoivent 0 automatiquement. Sans valeur par défaut, l'ajout d'une colonne NOT NULL échouerait sur une table non vide.
- **Pas de UNIQUE** : deux catégories peuvent avoir la même position. Sinon, réordonner deux catégories (échanger 1 et 2) violerait temporairement la contrainte. Le tri se fait donc par position, puis par id pour départager.
- `chk_categories_position CHECK (position >= 0)` : même règle que `tier_list_items.position`.

### API de lecture
- Quatre routes : `GET /api/games`, `GET /api/games/{game}` (jeu et catégories), `GET /api/games/{game}/{category}` (liste des fiches) et `GET /api/games/{game}/{category}/{slug}` (fiche complète, PostgreSQL + MongoDB).
- **Couches respectées** : le controller lit l'URL et appelle le service, le service applique les règles et appelle les repositories, et seuls des **DTO** (records Java) sortent de l'API, jamais les entités.
- **Erreurs claires** au format standard ProblemDetail : 404 avec un message qui dit ce qui manque (jeu, catégorie ou fiche), 400 si un slug de l'URL a un format invalide (validé avec `@Pattern` et `@Size` avant d'arriver au service).
- Une fiche sans détail MongoDB est renvoyée avec `data: {}` plutôt qu'en 404 : elle existe, son détail n'est simplement pas encore rempli.
- **Tests** : services testés avec Mockito (sans base), controllers avec MockMvc (codes HTTP et JSON), repositories et jeu d'essai sur les vraies bases Docker.

### Jeu d'essai
- **Choix : une classe Java (`DevDataSeeder`) qui lit un fichier JSON par jeu**, plutôt qu'un script SQL pour PostgreSQL et un autre pour MongoDB. Une fiche n'est écrite qu'à un seul endroit, donc les deux bases ne peuvent pas se contredire.
- **Seulement en développement** grâce au profil Spring `dev` (`@Profile("dev")`) : en production et dans les tests, la classe n'existe pas.
- **Relançable sans doublons** grâce à l'« upsert » : chaque élément est cherché par son slug, mis à jour s'il existe, créé sinon. Les ids ne changent pas, donc les futurs favoris et tier lists restent valides. Une remise à zéro (tout supprimer puis recréer) aurait effacé ces données à cause des `ON DELETE CASCADE`.
- Prouvé par un test qui lance le jeu d'essai deux fois, et par deux démarrages réels (mêmes 110 fiches, mêmes ids). Détail dans `jeu-essai.md`.
