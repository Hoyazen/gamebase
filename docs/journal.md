# Journal de projet

## Étape 1 : bases de données et squelette du back (en cours)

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

### Reste à faire pour terminer l'étape 1
- API de lecture des jeux et des fiches.
