# Sources pour rédiger le dossier de projet

Aide-mémoire pour l'écriture du dossier : **où trouver la matière** de chaque partie, quels **extraits de code** montrer, et quel **jeu d'essai** présenter. Ce n'est pas le dossier : il est rédigé à part.

Calendrier : dossier à rendre le **11 décembre 2026**, examen le **14 décembre 2026**. Code gelé depuis le 30/11/2026 (corrections indispensables seulement).

**Référence** : référentiel d'évaluation officiel du titre Concepteur développeur d'applications, **TP-01281, millésime 04**, arrêté du 26/04/2023. Plan du dossier pour un **projet réalisé en entreprise**.

**Format** : **40 à 60 pages**, sans compter la page de garde, le sommaire et les annexes. **Annexes : 40 pages au maximum.**

---

## 1. Plan du dossier et fichiers à utiliser

Les parties dans l'ordre du référentiel. « À produire » = la matière n'existe pas encore dans le dépôt : c'est à faire avec mes propres logiciels (diagrammes, captures d'écran).

| Partie du dossier | Où trouver la matière |
|---|---|
| **1. Liste des compétences mises en œuvre** | tableau de la section 2 ci-dessous |
| **2. Cahier des charges ou expression des besoins** | `README.md` (présentation : site d'informations multi-jeux, premier jeu Silver Palace, modèle Prydwen) ; maquette validée (`maquette/`, hors du dépôt Git) ; pages et routes : `plan-etape-2.md` ; comptes, favoris et RGPD : `plan-etape-3.md` ; espace admin et son périmètre : `plan-etape-4.md` ; mise en ligne : `plan-etape-5.md` |
| **3. Présentation de l'entreprise et du service** | **à produire** (rien dans le dépôt) : l'entreprise d'accueil du stage, le service, mon rôle |
| **4. Gestion de projet** | |
| — planning et suivi | feuille de route en 5 étapes, découpées en sous-étapes avec cases cochées (`plan-etape-2.md` à `plan-etape-5.md`) ; historique Git (un commit par petite étape) et tags `etape-2`, `etape-3`, `etape-4`, `v1.0.0` ; bilans de fin d'étape dans `journal.md` ; report de la mise en ligne et sa décision (`journal.md`, « 5f : mise en ligne reportée ») |
| — environnement humain | **à produire** : tuteur, interlocuteurs, validations (maquette validée, plans d'étape validés, réponses aux questions de chaque plan) |
| — objectifs de qualité | règles des plans d'étape (« Règles pour chaque sous-étape ») : tests livrés avec chaque fonctionnalité, test d'accès refusé, une ligne de `securite.md` par protection, vérification dans le navigateur ; ESLint, CI, Dependabot (`journal.md`, 5b) ; Lighthouse avant / après / final (`journal.md`, `docs/audits/`) ; accessibilité WCAG 2.2 / RGAA 4.1 (section « Accessibilité » de `journal.md`) |
| **5. Spécifications fonctionnelles** | |
| — contraintes et livrables attendus | stack imposée, RGPD, sécurité, responsive, anglais en V1 ; livrables : application, dépôt, documentation (`deploiement.md`, `admin.md`, `plan-de-tests.md`) ; contraintes de la mise en ligne (`journal.md`, 5f) |
| — architecture logicielle | couches controller → service → repository et DTO (`journal.md`, étape 1, « API de lecture ») ; deux bases et leur rôle (étape 1) ; front React, `api/client.js`, mises en page (étape 2) ; architecture de production à 4 conteneurs (`journal.md`, 5d ; schéma en tête de `docker-compose.prod.yml`) |
| — maquettes et enchaînement des maquettes | `maquette/` (un fichier par page) ; routes du front (`plan-etape-2.md`) ; **enchaînement à produire** (schéma de navigation : accueil → jeu → liste → fiche ; login → compte → favoris → admin) |
| — modèle entités-associations et modèle physique | **à produire** (diagrammes) à partir de : `db/migration/V1__create_tables.sql` à `V11__add_entry_audit.sql` (tables, clés, contraintes), `journal.md` (étape 1, « Migration Flyway V1 », « Index sur les clés étrangères » ; V2 à V11 dans les étapes suivantes) ; partie NoSQL : collection `entry_details` (`journal.md`, étape 1, et `plan-etape-4.md`, partie 2) |
| — script de création ou de modification de la base | `backend/src/main/resources/db/migration/V1__create_tables.sql` (création) et une migration de modification, par exemple `V7__add_portrait_cards_and_category_filters.sql` (contrainte CHECK recréée, nouvelle table) ou `V11__add_entry_audit.sql` (colonnes et table d'audit) ; scripts admin `backend/scripts/promote-admin.sql` ; comptes à moindre privilège `deploy/initdb/` |
| — diagramme de cas d'utilisation | **à produire** ; acteurs et cas : visiteur (consulter jeux, listes, fiches, tier list ; s'inscrire ; se connecter), USER (favoris, mot de passe, supprimer son compte), ADMIN (créer, modifier, supprimer une fiche ; journal ; contrôle de cohérence) ; source : routes de `SecurityConfig` et des contrôleurs, `securite.md` |
| — diagramme de séquence des cas les plus significatifs | **à produire** ; candidats : **création d'une fiche par l'admin** (front → `AdminEntryController` → `AdminEntryService` → PostgreSQL, audit, MongoDB, commit ou compensation : `plan-etape-4.md`, partie 2, « Ordre d'écriture ») ; **connexion** (CSRF, `AuthService`, limite des tentatives, BCrypt, JWT en cookie : `plan-etape-3.md`, `journal.md` 3a) |
| **6. Spécifications techniques, y compris pour la sécurité** | choix techniques et leurs raisons : `journal.md` (passage à Spring Boot 4.2, Flyway, MongoDB et champ `data`, JWT en cookie `HttpOnly` plutôt que `localStorage`, CSRF, cohérence entre les deux bases) ; tableaux « Décisions » des plans d'étape ; production : `journal.md` (5d), `docker-compose.prod.yml`, `frontend/Caddyfile` |
| **7. Réalisations : extraits de code significatifs et arguments des choix, y compris pour la sécurité** | section 3 ci-dessous, dans l'ordre du référentiel : captures d'écran d'interfaces **et le code correspondant** ; composants métier ; composants d'accès aux données ; autres composants (contrôleurs, sécurité, déploiement). Captures d'écran **à produire** (ordinateur et téléphone) |
| **8. Éléments de sécurité** | `securite.md` (une ligne par mesure, avec sa référence OWASP) ; bilans « Les failles OWASP traitées » des étapes 3 et 4 dans `journal.md` ; tableau OWASP de `plan-etape-4.md` et de `plan-etape-5.md` |
| **9. Plan de tests** | `plan-de-tests.md` |
| **10. Jeu d'essai de la fonctionnalité la plus représentative** (entrée, attendu, obtenu, **analyse des écarts**) | section 4 ci-dessous ; `AdminEntryIntegrationTest` ; `jeu-essai.md` (contraintes de la base) |
| **11. Veille sur les vulnérabilités de sécurité** | `securite.md` ; `journal.md` : passage à Spring Boot 4.2 (fin des correctifs gratuits de la 3.5) ; CSRF désactivé par le support JWT de Spring Security (faille trouvée, corrigée et testée) ; interprétation de `{…}` et `${…}` par Bean Validation (CWE-917) ; Google Fonts et RGPD (jugement LG München, 2022) ; MockMvc qui n'écrit pas `SameSite` ; Dependabot et `npm audit` (5b) ; recommandations CNIL (mots de passe 2022, cookies 2020, comptes à privilèges) ; OWASP Top 10 2021 utilisé comme référence |

### Annexes (40 pages au maximum)
Le référentiel demande, **pour la fonctionnalité la plus représentative** (ici : création d'une fiche par l'admin, section 4) :
| Annexe | Où la trouver |
|---|---|
| Les maquettes | pas de maquette pour l'espace admin (`plan-etape-4.md`, partie 6 « Design ») : captures **à produire** du formulaire réalisé, avec la mention qu'il reprend les composants des pages maquettées (`FormField`, `PageHero`…) |
| Les captures d'écran avec le code correspondant | captures **à produire** : formulaire vide, formulaire avec erreurs (400), conflit de version (409), suppression en deux temps ; code : `frontend/src/pages/AdminEntryPage.jsx`, `frontend/src/adminRules.js`, `frontend/src/api/admin.js` |
| Le code des composants métier | `backend/src/main/java/me/gamebase/service/AdminEntryService.java`, `AuditService.java`, `TransactionHooks.java` |
| Le code des composants d'accès aux données | `EntryRepository.java`, `AuditEventRepository.java`, `EntryDetailRepository.java` ; `model/Entry.java`, `model/EntryDetail.java`, `model/AuditEvent.java` ; `V11__add_entry_audit.sql` |
| Le code des autres composants | `AdminEntryController.java`, `EntryCreateRequest.java`, `EntryUpdateRequest.java`, `EntryDataValidator.java`, `GlobalExceptionHandler.java` (409, 400), `SecurityConfig.java` (route admin) |

Ne pas mettre en annexe ce qui n'est pas demandé (rapports Lighthouse, journal complet) : le garder pour l'oral si besoin. La preuve de la rupture de stock (`docs/preuves/vps-non-disponible.png`) peut accompagner la partie gestion de projet.

Autres sources utiles : la section « Accessibilité » à la fin de `journal.md` (critères WCAG 2.2 et RGAA 4.1) ; `admin.md` (premier admin par script SQL, compte dédié) ; `jeu-essai.md`.

---

## 2. Compétences du référentiel et où elles apparaissent

Les 11 compétences du référentiel (TP-01281, millésime 04), réparties en 3 activités types.

| Compétence | Ce qui la montre dans Gamebase | Fichiers |
|---|---|---|
| **Activité 1 — Développer une application sécurisée** | | |
| Installer et configurer son environnement de travail en fonction du projet | Docker Compose (bases de développement et de test), Maven Wrapper, `.env`, Vite et son proxy, ESLint, profils Spring | `journal.md` (étape 1, 5a), `README.md`, `docker-compose.yml` |
| Développer des interfaces utilisateur | 13 pages React d'après la maquette, composants communs, responsive, accessibilité, formulaires | `journal.md` (étape 2 ; 3b ; 4c ; « Accessibilité ») |
| Développer des composants métier | services : fiches et listes, tier list, comptes (BCrypt, JWT, limite des tentatives), favoris, admin (verrou optimiste, compensation, journal, purge) | `journal.md` (étapes 1, 3a, 4b, 4e), `plan-etape-4.md` |
| Contribuer à la gestion d'un projet informatique | feuille de route, plans d'étape et sous-étapes, Git, CI, report argumenté de la mise en ligne | plans d'étape, `journal.md` (5f) |
| **Activité 2 — Concevoir et développer une application sécurisée organisée en couches** | | |
| Analyser les besoins et maquetter une application | maquette validée, écarts justifiés (largeur, cartes), pages sans maquette | `journal.md` (étape 2), `plan-etape-2.md` |
| Définir l'architecture logicielle d'une application | couches, DTO, deux bases, « des données, pas du code », proxy Caddy, conteneurs | `journal.md` (étapes 1, 2, 5d), `plan-etape-5.md` |
| Concevoir et mettre en place une base de données relationnelle | 11 migrations Flyway, contraintes nommées, index, `ON DELETE CASCADE` / `RESTRICT`, comptes à moindre privilège | `journal.md` (étape 1), `db/migration/`, `jeu-essai.md` |
| Développer des composants d'accès aux données SQL et NoSQL | repositories JPA (méthodes dérivées, JPQL), MongoDB (`MongoRepository`, projection), cohérence entre les deux | `journal.md` (étapes 1, 2, 4b, 4e) |
| **Activité 3 — Préparer le déploiement d'une application sécurisée** | | |
| Préparer et exécuter les plans de tests d'une application | 237 tests back, 242 tests front, recette | `plan-de-tests.md` |
| Préparer et documenter le déploiement d'une application | images Docker, compose de production, procédure complète, sauvegardes et restauration testées | `deploiement.md`, `journal.md` (5d, 5e, 5f) |
| Contribuer à la mise en production dans une démarche DevOps | GitHub Actions, Dependabot, `deploy.sh`, mise en ligne reportée et démonstration sur la pile de production locale | `journal.md` (5b, 5f), `.github/` |

---

## 3. Extraits de code proposés

Classés dans l'ordre de la partie « Réalisations » du référentiel : interfaces (capture d'écran **et** code correspondant), composants métier, composants d'accès aux données, autres composants. Choisir **un ou deux extraits par catégorie**, pas plus : un extrait court et bien expliqué vaut mieux qu'une page de code. Pour chacun, donner l'argument du choix, y compris pour la sécurité. Les lignes indiquées correspondent au code du 30/11/2026 (tag `v1.0.0`).

### Interfaces : capture d'écran et code correspondant
Chaque extrait va avec la capture de l'écran qu'il produit (à faire : formulaire admin avec ses erreurs, liste filtrée).
| Extrait | Fichier et lignes | Pourquoi le montrer |
|---|---|---|
| Envoi du formulaire d'une fiche (admin) | `frontend/src/pages/AdminEntryPage.jsx`, l. 183-214 (`handleSubmit`) | vérification dans le navigateur avant l'envoi, puis affichage des erreurs du serveur sous chaque champ (400) et du conflit de version (409) avec la nouvelle version reprise après l'enregistrement |
| Filtres d'une liste construits à partir des données | `frontend/src/pages/CategoryPage.jsx`, l. 107-120 (`category.filters`, `every`) | aucun nom de catégorie ni de filtre dans le code : un nouveau jeu = des données, pas du code |
| Appel de l'API avec le token CSRF | `frontend/src/api/client.js`, l. 64-92 (`csrfToken`, `sendJson`) | le seul endroit qui écrit vers l'API ; protection CSRF côté front |

### Composants métier
| Extrait | Fichier et lignes | Pourquoi le montrer |
|---|---|---|
| Création d'une fiche dans les deux bases | `backend/src/main/java/me/gamebase/service/AdminEntryService.java`, l. 69-96 (`createEntry`) puis l. 179-191 (`writeData`) | règle « PostgreSQL décide, MongoDB suit » : `saveAndFlush` avant MongoDB, conflit de slug transformé en 409, journal dans la même transaction, compensation si PostgreSQL annule |
| Modification avec verrou optimiste | même fichier, l. 98-147 (`updateEntry`) | 409 si la fiche a changé, champs modifiés calculés pour le journal, rien n'est écrit si rien ne change |
| Limite des tentatives de connexion | `backend/src/main/java/me/gamebase/service/LoginAttemptService.java`, l. 64-95 | 5 échecs par email, 20 par IP, table bornée (10 000), nettoyage planifié |

### Composants d'accès aux données : SQL
| Extrait | Fichier et lignes | Pourquoi le montrer |
|---|---|---|
| Tables `entries`, `users`, `favorites` | `backend/src/main/resources/db/migration/V1__create_tables.sql`, l. 34-76 | contraintes nommées (`uq_entries_category_slug`, `chk_users_login_method`, `pk_favorites`), `ON DELETE CASCADE` / `RESTRICT` |
| Requête JPQL qui crée directement un DTO | `backend/src/main/java/me/gamebase/repository/EntryRepository.java`, l. 35-40 (`findAllKeys`) | seules les trois clés sont lues, pas les entités ; requête à paramètres, jamais de concaténation |
| Purge en une requête | `backend/src/main/java/me/gamebase/repository/AuditEventRepository.java`, l. 17-25 | `@Modifying @Query("DELETE … WHERE e.createdAt < :limit")` : une seule requête au lieu d'une par ligne (RGPD) |

### Composants d'accès aux données : NoSQL
| Extrait | Fichier et lignes | Pourquoi le montrer |
|---|---|---|
| Document MongoDB | `backend/src/main/java/me/gamebase/model/EntryDetail.java`, l. 16-37 | `@Document`, index unique composé sur (`game`, `category`, `slug`), contenu libre dans une `Map` (`data`) |
| Repository MongoDB avec projection | `backend/src/main/java/me/gamebase/repository/EntryDetailRepository.java`, l. 14-32 | méthodes dérivées ; `@Query` avec `fields` : seules les clés sont lues pour le contrôle de cohérence |
| Validation du contenu libre | `backend/src/main/java/me/gamebase/dto/EntryDataValidator.java`, l. 31 (`KEY`) et l. 40-106 | refus des clés `$…` et `.` (injection NoSQL), profondeur et taille limitées, chemin de l'erreur sans recopier la clé (CWE-917) |

### Autres composants : contrôleurs
| Extrait | Fichier et lignes | Pourquoi le montrer |
|---|---|---|
| Création d'une fiche (admin) | `backend/src/main/java/me/gamebase/controller/AdminEntryController.java`, l. 49-57 | slugs validés dans l'adresse (`@Pattern`, `@Size`), corps validé (`@Valid`), id de l'admin lu dans le token, réponse 201 avec un DTO |
| Favoris sans IDOR | `backend/src/main/java/me/gamebase/controller/FavoriteController.java`, l. 53-69 | l'utilisateur vient toujours du token (`CurrentUser.id(jwt)`), jamais de l'adresse |

### Autres composants : sécurité
| Extrait | Fichier et lignes | Pourquoi le montrer |
|---|---|---|
| Chaîne de filtres de Spring Security | `backend/src/main/java/me/gamebase/config/SecurityConfig.java`, l. 88-121 | CSRF remis sur toutes les écritures (le support JWT le désactivait), refus par défaut (`anyRequest().authenticated()`), routes admin réservées au rôle ADMIN |
| Révocation des tokens | `backend/src/main/java/me/gamebase/config/TokenVersionConverter.java`, l. 32-48 | `token_version` et rôle comparés à la base à chaque requête : déconnexion de tous les appareils, rôle retiré tout de suite |
| Vraie IP derrière le proxy | `backend/src/main/resources/application-prod.properties` (fichier entier) et `backend/src/test/java/me/gamebase/UntrustedProxyIntegrationTest.java` | l'en-tête `X-Forwarded-For` n'est cru que depuis le réseau Docker ; le test prouve qu'un client ne peut pas contourner la limite |
| En-têtes et HTTPS | `frontend/Caddyfile`, bloc `header` | HSTS, CSP stricte, `nosniff`, `frame-ancestors`, limite de 512 Ko |

### Autres composants : déploiement et DevOps (si la place le permet)
| Extrait | Fichier | Pourquoi le montrer |
|---|---|---|
| Workflow de CI | `.github/workflows/ci.yml` | conteneurs de service, permissions minimales, clé JWT générée au vol |
| Image du back | `backend/Dockerfile` | deux étapes, JRE Alpine, utilisateur non-root |
| Script de déploiement | `deploy/deploy.sh` | tag obligatoire, vérifications, sauvegarde avant déploiement, retour arrière |

---

## 4. Jeu d'essai : la fonctionnalité la plus représentative

### Proposition : **créer une fiche depuis l'espace admin**
Pourquoi celle-ci : elle traverse **toutes les couches** et **toutes les compétences techniques** du titre.
- **Interface** : le formulaire React, son éditeur JSON et la vérification avant l'envoi.
- **Contrôleur** : validation de l'adresse et du corps.
- **Composant métier** : l'ordre des écritures, le verrou et le journal.
- **Accès aux données SQL et NoSQL** : la ligne `entries` et le document `entry_details`.
- **Sécurité** : le rôle ADMIN, le token CSRF, l'injection NoSQL, le *mass assignment*.
- **Traçabilité** : `audit_events`.

`POST /api/admin/games/{game}/{category}`, par exemple sur `/api/admin/games/silver-palace/weapons`.
Les cas ci-dessous sont ceux de `AdminEntryIntegrationTest`, exécutés à chaque lancement des tests : 237 tests au vert le 30/11/2026. La colonne « Obtenu » est donc vérifiée par ces tests. Pour le dossier, **refaire les cas 1, 3 et 4 à la main** (formulaire, ou `curl` avec un compte ADMIN) et **capturer l'écran** : c'est la preuve attendue des « données obtenues ».

| # | Données en entrée | Données attendues | Données obtenues | Test |
|---|---|---|---|---|
| 1 | ADMIN connecté, token CSRF ; corps `{"slug":"sword","name":"Sword","rarity":4,"image":"/images/silver-palace/weapons/sword.webp","data":{"atk":30}}` | **201** ; réponse avec `slug` = `sword`, `version` = 0, `updatedAt` rempli ; une ligne dans `entries` ; un document dans `entry_details` ; un événement `CREATE` dans `audit_events` ; la fiche publique `GET /api/games/…/weapons/sword` renvoie `data.atk` = 30 | conforme | `creerModifierPuisSupprimer` |
| 2 | même corps, mais `slug` = `alpha` (déjà utilisé dans la catégorie) | **409** « An entry with this slug already exists in this category. » ; aucun événement d'audit | conforme | `slugDejaPrisRepond409` |
| 3 | `name` = `" "`, `image` = `https://evil.example/sword.webp`, `data` = `{"$where":"sleep(1000)"}` | **400**, une erreur par champ : `name` ; `image` « must be a path like /images/<game>/<folder>/<name>.webp » ; `data` « keys must contain only letters, digits, '_' and '-' (max 64) » ; rien dans les deux bases | conforme | `donneesInvalidesRepondent400AvecLeChamp` |
| 4 | corps valide, **USER** connecté (puis visiteur sans cookie) | **403** pour le USER, **401** pour le visiteur ; rien n'est créé | conforme | `routesAdminRefuseesAuxVisiteursEtAuxUtilisateurs` |
| 5 | ADMIN, corps valide, **sans** en-tête `X-XSRF-TOKEN` | **403** « Missing or invalid CSRF token. » ; rien n'est créé | conforme | `ecrituresAdminSansTokenCsrfRepondent403` |
| 6 | ADMIN, corps valide, catégorie `nope` | **404** | conforme | `jeuOuCategorieInconnusRepondent404` |
| 7 | ADMIN, corps valide, **MongoDB en panne** (simulé) | erreur **500** au message général « An unexpected error occurred. » ; **aucune** ligne dans PostgreSQL, aucun événement d'audit (transaction annulée) | conforme | `mongoEnPanneRienNEstCreeDansPostgres` |
| 8 | création réussie dans MongoDB, puis transaction PostgreSQL annulée (simulé) | le document MongoDB est **supprimé** par la compensation | conforme | `creationAnnuleeApresMongoLeDocumentEstSupprime` |

### Analyse des écarts (demandée par le référentiel)
- **Sur la version figée (`v1.0.0`)** : aucun écart entre les données attendues et obtenues pour les 8 cas (tests au vert le 30/11/2026). À confirmer par les essais à la main et leurs captures.
- **Écarts rencontrés pendant le développement, puis corrigés** (`journal.md`, étape 4, « Les pièges trouvés ») :
  - des erreurs de validation arrivaient **sans leur champ** quand l'adresse avait aussi des contraintes (Spring lance alors une `HandlerMethodValidationException`) : le gestionnaire d'erreurs les range maintenant par champ ;
  - une erreur imprévue (MongoDB en panne) n'était pas transformée en **500** : un gestionnaire général a été ajouté, avec un message fixe ;
  - un deuxième enregistrement depuis le même formulaire donnait un **faux conflit (409)**, car le formulaire gardait l'ancienne version : il reprend maintenant la version renvoyée par le serveur ;
  - **cas sans écart mais limite connue** : la taille de `data` n'est vérifiée qu'après la lecture du JSON. Elle est maintenant limitée en amont par Caddy (512 Ko, réponse 413), mais seulement dans la pile de production.
- Pour chaque écart : ce qui était attendu, ce qui a été obtenu, la cause, la correction, et le test ajouté qui l'empêche de revenir.

### Variante plus courte, si la place manque
**Ajouter une fiche à ses favoris** (`PUT /api/me/favorites/{game}/{category}/{slug}`) : connecté, sans connexion (401), sans token CSRF (403), deux fois (un seul favori), fiche inconnue (404), et **un autre compte qui ne voit pas ce favori** (IDOR). Tests : `FavoriteIntegrationTest`, `FavoriteServiceTest`.
