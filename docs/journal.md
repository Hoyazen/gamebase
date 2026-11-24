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

### Reste à faire pour terminer l'étape 1
- Migration Flyway `V1__create_tables.sql` avec les tables du modèle de données.
- API de lecture des jeux et des fiches.
