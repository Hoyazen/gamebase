# Sources pour rédiger le dossier de projet

Aide-mémoire : où trouver la matière de chaque partie, quels extraits de code montrer, quel jeu d'essai présenter. Le dossier lui-même est rédigé à part.

- Dossier à rendre le **11 décembre 2026**, examen le **14 décembre 2026**. Code gelé depuis le 30/11/2026.
- Référentiel : titre CDA, **TP-01281, millésime 04** (arrêté du 26/04/2023), plan pour un projet réalisé en entreprise.
- Format : **40 à 60 pages** hors garde, sommaire et annexes ; **annexes : 40 pages au plus**.

---

## 1. Plan du dossier et fichiers à utiliser

Dans l'ordre du référentiel. « À produire » : la matière n'est pas dans le dépôt (diagrammes, captures).

| Partie du dossier | Où trouver la matière |
|---|---|
| **1. Compétences mises en œuvre** | section 2 ci-dessous |
| **2. Expression des besoins** | `README.md` ; maquette (`maquette/`, hors Git) ; pages et routes : `plan-etape-2.md` ; comptes et RGPD : `plan-etape-3.md` ; admin : `plan-etape-4.md` ; mise en ligne : `plan-etape-5.md` |
| **3. Entreprise et service** | **à produire** : entreprise d'accueil, service, mon rôle |
| **4. Gestion de projet** | |
| — planning et suivi | 5 étapes en sous-étapes cochées (`plan-etape-2.md` à `5`) ; un commit par petite étape, tags `etape-2`, `etape-3`, `etape-4`, `v1.0.0` ; bilans dans `journal.md` ; report de la mise en ligne (`journal.md`) |
| — environnement humain | **à produire** : tuteur, interlocuteurs, validations |
| — objectifs de qualité | règles des plans d'étape (tests avec chaque fonctionnalité, accès refusé, `securite.md`, vérification navigateur) ; ESLint, CI, Dependabot ; Lighthouse (`docs/audits/`) ; accessibilité WCAG 2.2 / RGAA 4.1 (`journal.md`) |
| **5. Spécifications fonctionnelles** | |
| — contraintes et livrables | stack imposée, RGPD, sécurité, responsive, anglais en V1 ; application, dépôt, documentation ; contraintes de la mise en ligne |
| — architecture logicielle | couches et DTO, deux bases (étape 1 du journal) ; front React, `api/client.js` (étape 2) ; production à 4 conteneurs (schéma en tête de `docker-compose.prod.yml`) |
| — maquettes et enchaînement | `maquette/` ; routes (`plan-etape-2.md`) ; enchaînement : `docs/dossier/enchainement.md` |
| — MCD et modèle physique | `docs/dossier/mcd.md` ; migrations `V1` à `V11` ; collection `entry_details` (`journal.md`, `plan-etape-4.md`) |
| — script de base de données | `V1__create_tables.sql` (création) ; une modification : `V7__add_portrait_cards_and_category_filters.sql` ou `V11__add_entry_audit.sql` ; `promote-admin.sql` ; `deploy/initdb/` |
| — cas d'utilisation | `docs/dossier/diagrammes/cas-utilisation.*` ; acteurs : visiteur, USER, ADMIN ; source : `SecurityConfig`, contrôleurs, `securite.md` |
| — diagrammes de séquence | `docs/dossier/diagrammes/sequence-creation-fiche.*` (PostgreSQL, audit, MongoDB, compensation) et `sequence-connexion.*` (CSRF, limite, BCrypt, JWT en cookie) |
| **6. Spécifications techniques et sécurité** | choix et raisons dans `journal.md` (Spring Boot 4.2, Flyway, `data` MongoDB, JWT en cookie `HttpOnly`, CSRF, cohérence des deux bases) ; tableaux « Décisions » des plans ; `docker-compose.prod.yml`, `Caddyfile` |
| **7. Réalisations** | section 3 ci-dessous ; captures **à produire** (ordinateur et téléphone) |
| **8. Sécurité** | `securite.md` ; bilans OWASP des étapes 3 et 4 (`journal.md`) ; tableaux OWASP de `plan-etape-4.md` et `plan-etape-5.md` |
| **9. Plan de tests** | `plan-de-tests.md` |
| **10. Jeu d'essai** (entrée, attendu, obtenu, écarts) | section 4 ci-dessous ; `docs/dossier/jeu-essai-resultats.md` ; `jeu-essai.md` |
| **11. Veille sécurité** | `journal.md` : fin des correctifs gratuits de Spring Boot 3.5 ; CSRF désactivé par le support JWT (trouvé, corrigé, testé) ; `{…}` et `${…}` dans Bean Validation (CWE-917) ; Google Fonts et RGPD (LG München, 2022) ; MockMvc sans `SameSite` ; Dependabot et `npm audit` ; CNIL (mots de passe 2022, cookies 2020, comptes à privilèges) ; OWASP Top 10 2021 |

### Annexes (40 pages au plus)
Pour la fonctionnalité la plus représentative (création d'une fiche par l'admin) :
| Annexe | Où la trouver |
|---|---|
| Maquettes | pas de maquette pour l'admin : captures du formulaire, qui reprend les composants maquettés (`FormField`, `PageHero`…) |
| Captures avec le code | captures : formulaire vide, erreurs (400), conflit (409), suppression en deux temps ; code : `AdminEntryPage.jsx`, `adminRules.js`, `api/admin.js` |
| Composants métier | `AdminEntryService.java`, `AuditService.java`, `TransactionHooks.java` |
| Accès aux données | `EntryRepository`, `AuditEventRepository`, `EntryDetailRepository` ; `Entry`, `EntryDetail`, `AuditEvent` ; `V11__add_entry_audit.sql` |
| Autres composants | `AdminEntryController`, `EntryCreateRequest`, `EntryUpdateRequest`, `EntryDataValidator`, `GlobalExceptionHandler`, `SecurityConfig` |

Pas en annexe ce qui n'est pas demandé (Lighthouse, journal complet) : à garder pour l'oral. La preuve de la rupture de stock (`docs/preuves/vps-non-disponible.png`) peut illustrer la gestion de projet.

---

## 2. Compétences du référentiel

| Compétence | Ce qui la montre | Fichiers |
|---|---|---|
| **Activité 1 — Développer une application sécurisée** | | |
| Installer et configurer son environnement | Docker Compose (dev et test), Maven Wrapper, `.env`, proxy Vite, ESLint, profils Spring | `journal.md`, `README.md`, `docker-compose.yml` |
| Développer des interfaces utilisateur | 13 pages React d'après la maquette, composants communs, responsive, accessibilité, formulaires | `journal.md` |
| Développer des composants métier | fiches, tier list, comptes (BCrypt, JWT, limite), favoris, admin (verrou, compensation, journal, purge) | `journal.md`, `plan-etape-4.md` |
| Contribuer à la gestion d'un projet | feuille de route, plans d'étape, Git, CI, report argumenté de la mise en ligne | plans, `journal.md` |
| **Activité 2 — Concevoir une application en couches** | | |
| Analyser les besoins et maquetter | maquette validée, écarts justifiés, pages sans maquette | `journal.md`, `plan-etape-2.md` |
| Définir l'architecture logicielle | couches, DTO, deux bases, « des données, pas du code », Caddy, conteneurs | `journal.md`, `plan-etape-5.md` |
| Concevoir une base relationnelle | 11 migrations, contraintes nommées, index, `CASCADE` / `RESTRICT`, comptes à moindre privilège | `db/migration/`, `jeu-essai.md` |
| Accès aux données SQL et NoSQL | JPA (méthodes dérivées, JPQL), MongoDB (projection), cohérence | `journal.md` |
| **Activité 3 — Préparer le déploiement** | | |
| Plans de tests | 237 tests back, 242 front, recette | `plan-de-tests.md` |
| Documenter le déploiement | images, compose de production, procédure, sauvegarde et restauration testées | `deploiement.md`, `journal.md` |
| Mise en production DevOps | GitHub Actions, Dependabot, `deploy.sh`, démonstration sur la pile locale | `journal.md`, `.github/` |

---

## 3. Extraits de code proposés

Un ou deux extraits par catégorie : court et bien expliqué vaut mieux qu'une page de code. Pour chacun, l'argument du choix.
⚠️ Les numéros de ligne correspondent au tag `v1.0.0`. Les commentaires du code ont été raccourcis depuis : revérifier les lignes avant de copier un extrait.

### Interfaces (capture et code)
| Extrait | Fichier et lignes | Pourquoi |
|---|---|---|
| Envoi du formulaire admin | `AdminEntryPage.jsx`, l. 183-214 (`handleSubmit`) | vérification avant envoi, erreurs 400 sous chaque champ, conflit 409, nouvelle version reprise |
| Filtres construits depuis les données | `CategoryPage.jsx`, l. 107-120 | aucun nom de catégorie dans le code |
| Appel avec token CSRF | `api/client.js`, l. 64-92 (`csrfToken`, `sendJson`) | seul point d'écriture vers l'API |

### Composants métier
| Extrait | Fichier et lignes | Pourquoi |
|---|---|---|
| Création dans les deux bases | `AdminEntryService.java`, l. 69-96 (`createEntry`), l. 179-191 (`writeData`) | PostgreSQL décide, MongoDB suit ; 409 sur slug pris ; journal dans la transaction ; compensation |
| Modification avec verrou optimiste | même fichier, l. 98-147 (`updateEntry`) | 409 si la fiche a changé, champs modifiés, rien d'écrit sans changement |
| Limite des tentatives | `LoginAttemptService.java`, l. 64-95 | 5 par email, 20 par IP, table bornée |

### Accès aux données : SQL
| Extrait | Fichier et lignes | Pourquoi |
|---|---|---|
| Tables `entries`, `users`, `favorites` | `V1__create_tables.sql`, l. 34-76 | contraintes nommées, `CASCADE` / `RESTRICT` |
| JPQL qui crée un DTO | `EntryRepository.java`, l. 35-40 (`findAllKeys`) | seules les clés sont lues, requête à paramètres |
| Purge en une requête | `AuditEventRepository.java`, l. 17-25 | `DELETE … WHERE e.createdAt < :limit` (RGPD) |

### Accès aux données : NoSQL
| Extrait | Fichier et lignes | Pourquoi |
|---|---|---|
| Document MongoDB | `EntryDetail.java`, l. 16-37 | `@Document`, index unique composé, contenu libre dans `data` |
| Repository avec projection | `EntryDetailRepository.java`, l. 14-32 | méthodes dérivées, `@Query` avec `fields` |
| Validation du contenu libre | `EntryDataValidator.java`, l. 31 et l. 40-106 | refus de `$` et `.`, profondeur et taille, clé jamais recopiée (CWE-917) |

### Contrôleurs
| Extrait | Fichier et lignes | Pourquoi |
|---|---|---|
| Création d'une fiche | `AdminEntryController.java`, l. 49-57 | slugs validés, `@Valid`, admin lu dans le token, 201 avec DTO |
| Favoris sans IDOR | `FavoriteController.java`, l. 53-69 | utilisateur toujours lu dans le token |

### Sécurité
| Extrait | Fichier et lignes | Pourquoi |
|---|---|---|
| Chaîne de filtres | `SecurityConfig.java`, l. 88-121 | CSRF remis, refus par défaut, routes admin |
| Révocation des tokens | `TokenVersionConverter.java`, l. 32-48 | `token_version` et rôle vérifiés à chaque requête |
| Vraie IP derrière le proxy | `application-prod.properties`, `UntrustedProxyIntegrationTest.java` | `X-Forwarded-For` cru seulement depuis Docker |
| En-têtes et HTTPS | `frontend/Caddyfile`, bloc `header` | HSTS, CSP, `nosniff`, `frame-ancestors`, 512 Ko |

### Déploiement (si la place le permet)
| Extrait | Fichier | Pourquoi |
|---|---|---|
| CI | `.github/workflows/ci.yml` | services, permissions minimales, clé JWT générée |
| Image du back | `backend/Dockerfile` | deux étapes, JRE Alpine, non-root |
| Déploiement | `deploy/deploy.sh` | tag obligatoire, vérifications, sauvegarde, retour arrière |

---

## 4. Jeu d'essai : créer une fiche depuis l'admin

Elle traverse toutes les couches : formulaire React, contrôleur, service (ordre des écritures, verrou, journal), SQL et NoSQL, sécurité (ADMIN, CSRF, injection NoSQL, mass assignment) et traçabilité (`audit_events`).

`POST /api/admin/games/{game}/{category}`, par exemple `/api/admin/games/silver-palace/weapons`.
Les cas sont ceux de `AdminEntryIntegrationTest` (au vert le 30/11/2026). Pour le dossier, refaire les cas 1, 3 et 4 à la main et les capturer.

| # | Entrée | Attendu | Obtenu | Test |
|---|---|---|---|---|
| 1 | ADMIN, CSRF ; `{"slug":"sword","name":"Sword","rarity":4,"image":"/images/silver-palace/weapons/sword.webp","data":{"atk":30}}` | **201**, `version` 0, `updatedAt` rempli ; une ligne `entries`, un document `entry_details`, un `CREATE` dans `audit_events` ; la fiche publique renvoie `data.atk` = 30 | conforme | `creerModifierPuisSupprimer` |
| 2 | même corps, `slug` = `alpha` (déjà pris) | **409** « An entry with this slug already exists in this category. », pas d'audit | conforme | `slugDejaPrisRepond409` |
| 3 | `name` = `" "`, `image` externe, `data` = `{"$where":"sleep(1000)"}` | **400**, une erreur par champ (`name`, `image`, `data`), rien dans les bases | conforme | `donneesInvalidesRepondent400AvecLeChamp` |
| 4 | USER connecté, puis visiteur | **403**, puis **401** ; rien de créé | conforme | `routesAdminRefuseesAuxVisiteursEtAuxUtilisateurs` |
| 5 | ADMIN sans `X-XSRF-TOKEN` | **403** « Missing or invalid CSRF token. » | conforme | `ecrituresAdminSansTokenCsrfRepondent403` |
| 6 | catégorie `nope` | **404** | conforme | `jeuOuCategorieInconnusRepondent404` |
| 7 | MongoDB en panne (simulé) | **500** « An unexpected error occurred. », rien dans PostgreSQL | conforme | `mongoEnPanneRienNEstCreeDansPostgres` |
| 8 | MongoDB écrit, puis PostgreSQL annulé (simulé) | document supprimé par la compensation | conforme | `creationAnnuleeApresMongoLeDocumentEstSupprime` |

### Analyse des écarts
- **Version `v1.0.0`** : aucun écart sur les 8 cas. À confirmer par les essais à la main.
- **Écarts trouvés pendant le développement, puis corrigés** (`journal.md`, étape 4, « Les pièges trouvés ») :
  - erreurs de validation sans leur champ quand l'URL avait aussi des contraintes (`HandlerMethodValidationException`) : rangées par champ maintenant ;
  - MongoDB en panne ne donnait pas un 500 propre : gestionnaire général ajouté, message fixe ;
  - faux conflit (409) au deuxième enregistrement : le formulaire reprend la version renvoyée ;
  - limite connue : la taille de `data` n'est vérifiée qu'après lecture du JSON ; Caddy la limite en amont (512 Ko, 413), seulement en production.
- Pour chaque écart : attendu, obtenu, cause, correction, et test ajouté.

### Variante plus courte
**Ajouter un favori** (`PUT /api/me/favorites/{game}/{category}/{slug}`) : connecté, visiteur (401), sans CSRF (403), deux fois (un seul favori), fiche inconnue (404), autre compte qui ne le voit pas (IDOR). Tests : `FavoriteIntegrationTest`, `FavoriteServiceTest`.
