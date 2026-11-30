# Plan de tests de Gamebase

Plan de tests de tout le projet : ce qui est testé, comment, où, et avec quels résultats.
**Résultats au 30/11/2026** : **237 tests back** et **242 tests front**, tous au vert, lint sans erreur. Intégration continue verte sur GitHub Actions.

---

## 1. Stratégie

### Pyramide des tests
| Niveau | Nombre | Outils | Ce qu'il vérifie | Vitesse |
|---|---|---|---|---|
| **Unitaires** (back) | 118 | JUnit 5, Mockito, AssertJ | une classe seule (service, règle de validation, contrôleur), sans base de données ; les dépendances sont simulées (*mocks*) | quelques secondes |
| **Intégration** (back) | 46 | `@SpringBootTest`, vraies bases de test | les requêtes JPA et MongoDB, les contraintes de la base, le jeu d'essai, les profils Spring | environ une minute |
| **Bout en bout et sécurité** (back) | 73 | MockMvc avec les vrais filtres de Spring Security, vrai Tomcat (`RANDOM_PORT`) pour le proxy | une requête HTTP complète : sécurité, contrôleur, service, deux bases ; les accès refusés | environ une minute |
| **Front** | 242 | Vitest, React Testing Library, jsdom ; API simulée | composants et pages tels que l'utilisateur les voit (textes, rôles, liens, formulaires) | environ 20 secondes |
| **Recette manuelle** | voir section 7 | navigateur, `curl`, outils de développement | parcours complets, mobile, en-têtes, pile de production | à chaque sous-étape |

Beaucoup de tests rapides en bas, moins de tests lents en haut : un défaut est trouvé au niveau le moins cher.

### Règles suivies pendant tout le projet
- **Chaque fonctionnalité arrive avec ses tests** (règle des plans d'étape), dont au moins un test d'**accès refusé** (401 sans connexion, 403 sans le rôle ou sans le token CSRF).
- **Les tests front vérifient ce que voit l'utilisateur** (rôles ARIA, textes, liens), pas les noms des composants. On peut ainsi réorganiser le code sans réécrire les tests (vérifié lors de la refactorisation de la fiche arme, page 6 du journal).
- **Un test de sécurité doit pouvoir échouer** : chaque protection importante a été retirée une fois pour voir son test échouer, puis remise. Exemples : log du refus 403, rôle dans `RequireAuth`, compensation MongoDB, error boundary, `Period.ofYears(1)` de la purge, en-tête `X-Forwarded-For` (journal, bilans des étapes 3 et 4).
- **Pas de temps réel dans les tests** : une `Clock` est injectée partout où une date compte (tokens, « Last updated », purge du journal) ; les tests utilisent une horloge fixe.
- **Les tests nettoient ce qu'ils créent** (comptes en `@…-test.example`, jeu et catégorie de test supprimés après chaque test).

---

## 2. Environnements

### Bases de test séparées (étape 5a)
Les tests n'utilisent **jamais** la base de développement.
| | Développement | Tests (local) | Tests (CI) |
|---|---|---|---|
| PostgreSQL | `gamebase-postgres`, port 5432, volume | `gamebase-postgres-test`, port **5433**, **en mémoire** (`tmpfs`) | conteneur de service `postgres:17`, port 5433 |
| MongoDB | `gamebase-mongo`, port 27017, volume | `gamebase-mongo-test`, port **27018**, en mémoire | conteneur de service `mongo:8`, port 27018 |
| Démarrage | `docker compose up -d` | `docker compose --profile test up -d` | automatique (GitHub Actions) |

- Les conteneurs de test ne démarrent qu'avec le profil Compose `test`. Leurs données sont en mémoire : la base est vide à chaque démarrage.
- **Profil Spring `test` imposé par Maven** (`maven-surefire-plugin`, `spring.profiles.active=test`) : `application-test.properties` (dans `src/test/resources`) pointe vers les bases de test. Si elles ne sont pas lancées, les tests échouent (« Connection refused » vers `localhost:5433`) au lieu d'écrire dans la base de développement. Vérifié : la base de développement est identique avant et après une exécution complète des tests (3 comptes, 111 fiches, 8 événements d'audit).
- Les tests qui changent de profil (`@ActiveProfiles`) remettent toujours `test` à côté (`{"test", "seed"}`, `{"test", "prod"}`), car `@ActiveProfiles` remplace le profil imposé.
- **Agent Mockito** déclaré au démarrage de la JVM des tests (`-javaagent`), plus d'avertissement « self-attaching ».

### Front
Aucune base ni aucun back : `fetch` est remplacé par une fonction simulée (`vi.fn`), qui renvoie les données d'essai de `src/testData.js`. `setupTests.js` ajoute les vérifications de jest-dom et nettoie entre deux tests.

### Intégration continue (GitHub Actions, `.github/workflows/ci.yml`)
À **chaque push et chaque pull request** :
| Job | Étapes |
|---|---|
| `backend` | conteneurs de service PostgreSQL 17 et MongoDB 8 (avec healthcheck), Java 21, clé JWT générée au vol, `./mvnw verify` (tous les tests back) |
| `frontend` | `npm ci`, `npm run lint`, `npm audit --omit=dev --audit-level=high`, `npm test`, `npm run build` |
| `docker` (sur `main` et les pull requests, si les deux autres sont verts) | build des images du back et du front, back non-root, `docker-compose.prod.yml` et `Caddyfile` valides |

Le commit est marqué en rouge si une seule étape échoue (vérifié avec un test qui échoue exprès sur une branche, étape 5b). Badge « CI » dans le `README.md`.
**Dependabot** propose chaque mois les mises à jour des dépendances (Maven, npm, actions, images Docker), et immédiatement celles de sécurité ; chacune passe par la CI avant d'être fusionnée.

### Pile de production locale
Pour la recette de la production (section 7.3) : `docker-compose.prod.yml` lancé sur mon PC, en `https://localhost` (`docs/deploiement.md`).

---

## 3. Tests unitaires du back (118)

| Classe de test | Nb | Ce qui est vérifié |
|---|---|---|
| `AdminEntryServiceTest` | 12 | création, modification, suppression d'une fiche : ordre des écritures (PostgreSQL avec `flush`, puis MongoDB), compensation enregistrée, verrou optimiste (409), champs modifiés dans le journal, rien n'est écrit si rien ne change, `updated_at` avec l'horloge simulée |
| `AuthServiceTest` | 15 | inscription (email en minuscules, pseudo unique sans tenir compte de la casse, email déjà pris = même réponse), connexion (même message et même temps de calcul que l'email existe ou non), changement de mot de passe et suppression du compte (mot de passe actuel exigé, `token_version` augmentée) |
| `EntryServiceTest` | 13 | lecture d'une fiche et d'une liste (PostgreSQL + MongoDB), 404 précis (jeu, catégorie, fiche), une seule requête MongoDB par liste (pas de N+1), attributs des listes (valeurs simples et objets plats seulement) |
| `GameServiceTest` | 11 | jeux triés (disponibles d'abord), catégories et filtres d'un jeu en une requête, « Latest character », jeu « coming soon » = 404 |
| `TierListServiceTest` | 9 | tier list d'un jeu, tiers et fiches dans l'ordre, 404 |
| `LoginAttemptServiceTest` | 8 | limite des échecs (5 par email, 20 par IP), oubli après 15 minutes, nettoyage, taille maximale de la table |
| `FavoriteServiceTest` | 6 | ajout (deux fois = un seul favori), retrait, état, fiche inconnue (404 sans rien enregistrer), liste en une requête |
| `AuditServiceTest` | 5 | journal dans l'ordre, purge après un an exactement (limite, 29 février, log du nombre) |
| `ConsistencyServiceTest` | 4 | orphelins MongoDB et fiches sans document, même slug dans une autre catégorie, log sans slug |
| `JwtServiceTest` | 3 | contenu du token (`sub`, `role`, `ver`, dates), jamais l'email |
| `EntryDataValidatorTest` | 11 | contenu libre `data` : clés `$where` et `a.b` refusées (injection NoSQL), profondeur, taille, images externes, nombres géants, clé refusée jamais recopiée dans le message |
| `PasswordValidatorTest` | 9 | 12 caractères minimum, 72 octets maximum (limite de BCrypt), accents et emojis |
| `EntryControllerTest`, `GameControllerTest`, `TierListControllerTest` | 5 + 4 + 3 | contrôleurs seuls (MockMvc `standaloneSetup`) : codes HTTP, JSON renvoyé (DTO), 400 sur un slug invalide, 404 au format ProblemDetail |

## 4. Tests d'intégration du back (46)
Sur les **vraies bases de test**.
| Classe de test | Nb | Ce qui est vérifié |
|---|---|---|
| `JpaRepositoryTests` | 22 | requêtes des repositories (tri par rareté avec les `NULL` à la fin, filtres, favoris avec leurs fiches…) et **contraintes de la base** (`UNIQUE`, `CHECK`, clés étrangères, `ON DELETE CASCADE` / `RESTRICT`), refusées avec leur nom (`chk_users_login_method`…) |
| `EntryDetailRepositoryTests` | 5 | documents MongoDB, index unique (`game`, `category`, `slug`), projection des seules clés |
| `DevDataSeederTest` | 16 | jeu d'essai relançable sans doublon ni changement d'id, filtres et tier list remplacés, fiche modifiée par l'admin respectée, erreurs claires (catégorie ou fiche inconnue dans la tier list) |
| `SeedProfileTest` | 1 | profil `seed` : le chargeur existe, l'application n'est **pas** une application web, les données sont en base |
| `ProdProfileTest` | 1 | profil `prod` : le chargeur n'existe pas |
| `GamebaseApplicationTests` | 1 | l'application démarre et se connecte aux deux bases |

## 5. Tests de bout en bout et de sécurité du back (73)
Une requête HTTP complète, avec les **vrais filtres de Spring Security** et les bases de test.
| Classe de test | Nb | Ce qui est vérifié |
|---|---|---|
| `SecurityIntegrationTest` | 33 | voir le tableau des failles ci-dessous |
| `AdminEntryIntegrationTest` | 21 | espace admin : 401 / 403 / 403 sans CSRF sur chaque route, parcours créer → modifier → supprimer, 409 (slug pris, version dépassée), 400 avec le champ, *mass assignment*, MongoDB en panne, transactions annulées et compensation, favoris et tier lists après suppression, journal, purge, contrôle de cohérence |
| `AccountIntegrationTest` | 9 | espace compte : 401, 403 sans CSRF, changement de mot de passe (autres appareils déconnectés), mot de passe actuel faux (400, rien ne change), limite des tentatives, suppression du compte et de ses favoris |
| `FavoriteIntegrationTest` | 7 | favoris : 401, 403 sans CSRF, parcours complet, tri, **IDOR** entre deux comptes, 404, 400 |
| `TrustedProxyIntegrationTest` | 2 | **vrai Tomcat** : derrière un proxy de confiance, la limite des tentatives utilise la vraie IP (`X-Forwarded-For`) ; cookie CSRF `Secure` et `SameSite=Strict` |
| `UntrustedProxyIntegrationTest` | 1 | **vrai Tomcat** : un `X-Forwarded-For` envoyé par un client qui n'est pas un proxy de confiance est ignoré |

### Les failles couvertes par des tests (OWASP Top 10 2021)
| Faille | Tests (classe : ce qu'ils prouvent) |
|---|---|
| **A01 Broken Access Control** | `SecurityIntegrationTest` : routes admin refusées à un visiteur (401) et à un USER (403) ; `AdminEntryIntegrationTest` : chaque route admin ; `FavoriteIntegrationTest.unUtilisateurNeVoitNiNeModifieLesFavorisDUnAutre` (IDOR) ; `AdminEntryIntegrationTest.leCorpsNePeutPasDeplacerNiRenommerLaFiche` (*mass assignment*) |
| **A01 — CSRF** | `connexionSansTokenCsrfRepond403`, `connexionAvecUnTokenCsrfFauxRepond403`, `csrfResteActifQuandLaRequeteContientUnToken` (le support JWT désactivait le CSRF : le test échoue sans la correction), écritures admin, compte et favoris sans token → 403 |
| **A02 Cryptographic Failures** | mot de passe jamais renvoyé ni enregistré en clair (`connexionPoseUnCookieSecuriseEtNeRenvoieJamaisLeMotDePasse`) ; cookies `Secure` hors profil `dev` |
| **A03 Injection** | `EntryDataValidatorTest` (`$where`, `a.b`, `${1+1}{evil}`) ; `donneesInvalidesRepondent400AvecLeChamp` (image externe) ; slugs invalides → 400 |
| **A04 Insecure Design** | verrou optimiste (409) ; taille et profondeur de `data` ; table des tentatives bornée ; un visiteur ne peut pas bloquer tout le monde derrière le proxy |
| **A05 Security Misconfiguration** | `lesAutresPointsDActuatorNeSontPasAccessibles` ; `actuatorHealthRepondUpSansConnexionEtSansDetails` ; erreur imprévue → 500 sans détail ; cookie expiré qui ne casse pas les pages publiques ; `ProdProfileTest` (pas de jeu d'essai en production) |
| **A07 Identification and Authentication Failures** | token modifié, signé avec une autre clé, `alg: none`, expiré, d'une ancienne version, d'un compte supprimé → 401 ; 6ᵉ tentative → 429 même avec le bon mot de passe ; `X-Forwarded-For` ne contourne pas la limite ; même message pour un email inconnu ; mot de passe de 12 caractères minimum |
| **A08 Software and Data Integrity Failures** | MongoDB en panne → rien dans PostgreSQL ; transaction annulée → document MongoDB supprimé ou remis ; orphelin détecté par le contrôle de cohérence |
| **A09 Security Logging and Monitoring Failures** | `refusAdminEcritsDansLesLogs` (code, id, IP, adresse encodée), `refusHorsAdminPasEcritsDansCeLog` ; journal d'audit dans la même transaction, gardé après la suppression du compte |
| **RGPD** | suppression réelle du compte et de ses favoris ; purge du journal après un an ; Privacy Policy qui annonce les vraies durées (test front) |

## 6. Tests du front (242, dans 34 fichiers)
| Fichiers | Nb | Ce qui est vérifié |
|---|---|---|
| `pages/EntryPage.test.jsx` | 36 | les 4 modèles de fiches (arme, epiphany, artefact, personnage) : en-tête, sections affichées seulement si leurs données existent, sliders, onglets, « Last updated », fiche inconnue → 404, error boundary |
| `pages/CategoryPage.test.jsx` | 19 | listes : recherche, filtres (rareté, élément, rôle) combinés et remis à zéro, cartes selon `card_style`, catégorie inconnue sans appel à l'API |
| `pages/LoginPage.test.jsx` | 18 | connexion et inscription : règles des champs (mêmes messages que le back), erreurs du serveur sous les champs, retour sur la page demandée **sans redirection ouverte** |
| `pages/TierListPage.test.jsx` | 13 | tiers dans l'ordre, filtre « Highlight », accessibilité (titres, listes) |
| `pages/AdminPage.test.jsx`, `AdminEntryPage.test.jsx`, `AdminCategoryPage.test.jsx` | 12 + 11 + 5 | espace admin : **un USER voit la 404 sans appel à l'API**, corps envoyé exact avec le token CSRF, JSON invalide bloqué avant l'envoi, 400 et 409 affichés, suppression en deux temps, journal, contrôle de cohérence |
| `pages/AccountPage.test.jsx`, `FavoritesPage.test.jsx` | 10 + 6 | espace compte et favoris |
| `pages/GamePage`, `HomePage`, `GuidesPage`, `LegalPages` | 8 + 5 + 1 + 6 | pages du jeu et du site, pages légales (cookies strictement nécessaires, durées de conservation) |
| `authRules.test.js`, `adminRules.test.js` | 12 + 10 | règles des formulaires (12 caractères, 72 octets, pseudo, JSON de `data`, chemin d'image) |
| `api/client.test.js` | 6 | seul endroit qui appelle `fetch` : erreurs transformées en `ApiError`, **token CSRF recopié** dans l'en-tête |
| `images.test.js` | 6 | chaque image attendue par le jeu d'essai existe, aucune image inutilisée, noms conformes, versions réduites présentes |
| composants (`EntryCard`, `FavoriteButton`, `Tabs`, `Sidebar`, `SiteNav`, `GameNav`, `Footer`…) | 54 | comportements partagés : liens actifs (`aria-current`), menu mobile, onglets au clavier, bouton favori (`aria-pressed`) |
| `text.test.js`, `gameLinks.test.js` | 5 + 4 | mise en forme des dates et des stats, ordre des rubriques |

Qualité : **ESLint** (`npm run lint`), configuration recommandée pour React, sans erreur.

---

## 7. Tests manuels (recette)

### 7.1 Méthode
À la fin de chaque sous-étape, vérification de bout en bout **dans le navigateur**, front et back lancés, sur ordinateur et en mode téléphone (outils de développement). Chaque vérification est notée dans le plan de l'étape (case cochée) et dans `journal.md`.

### 7.2 Parcours vérifiés (développement)
| Parcours | Résultat attendu | Où c'est noté |
|---|---|---|
| Visiteur : accueil → jeu → liste → recherche et filtres → fiche → fiche liée | contenus de la maquette, filtres combinés, retour en haut de page | `plan-etape-2.md` |
| Responsive (< 792 px) | menu burger plein écran, une colonne, onglets en grille | `plan-etape-2.md` |
| Inscription, connexion, déconnexion | cookie `HttpOnly`, retour sur la page demandée | `plan-etape-3.md` |
| Favoris | ajout, liste groupée, retrait ; 401 visiteur | `plan-etape-3.md` |
| Changement de mot de passe | autres appareils déconnectés, 403 sans CSRF | `plan-etape-3.md` |
| Suppression du compte | compte et favoris supprimés (0 en base) | `plan-etape-3.md` |
| Admin : créer, modifier (409 entre deux onglets), supprimer en deux temps | journal « Recent changes », « Last updated » | `plan-etape-4.md` |
| Admin : refus | 404 pour un visiteur et un USER, log `WARN` du 403 | `plan-etape-4.md` |
| Contrôle de cohérence | orphelin créé avec `mongosh`, détecté, corrigé | `plan-etape-4.md` |
| Performance | Lighthouse mobile sur 5 pages, avant / après / final | `journal.md`, `docs/audits/` |

### 7.3 Recette de la pile de production (sur mon PC, `https://localhost`)
| Test | Résultat attendu | Obtenu (5d, 5e) |
|---|---|---|
| `dcp ps` | bases et back `healthy`, seul Caddy publie des ports | ✅ |
| Inscription, connexion, cookies | `Secure`, `HttpOnly`, `Strict` | ✅ |
| Console du navigateur | aucune erreur CSP | ✅ |
| `curl -skI https://localhost/` | 7 en-têtes de sécurité, sans `Server` ni doublon | ✅ |
| `curl -sI http://localhost/` | 308 vers HTTPS | ✅ |
| `/actuator/health` depuis l'extérieur | la page HTML du site, pas le JSON d'Actuator | ✅ |
| Corps de 600 Ko vers `/api` | 413 | ✅ |
| `dcp exec backend id` | `uid=100(app)` | ✅ |
| Compte PostgreSQL du back | pas super-utilisateur, propriétaire de la base | ✅ |
| Compte MongoDB du back | ne voit que la base gamebase, `admin.system.users` refusé | ✅ |
| 21 échecs de connexion | vingt 401 puis 429, vraie IP dans les logs (pas `172.30.0.x`) | ✅ |
| Profil `seed`, deux fois | 110 fiches, code 0, mêmes `count` / `min` / `max` | ✅ |
| Sauvegarde, `down -v`, restauration (« non » puis « RESTAURER ») | mêmes nombres (users 1, entries 110, favorites 1, documents 21), compte, favori, 0 orphelin | ✅ (`deploiement.md`) |

### 7.4 Recette en production (à faire lors de la mise en ligne)
`docs/deploiement.md`, section 19 : redirections, en-têtes, ports fermés vus d'Internet, vraie IP, CSP, SSL Labs, securityheaders.com, Lighthouse.

---

## 8. Procédure pour lancer les tests
Commandes pour **Git Bash**, depuis la racine du projet.

### Back
```bash
# 1. Variables des bases de test dans .env (une seule fois) : voir .env.example (TEST_*)
# 2. Bases de test
docker compose --profile test up -d
# 3. Tous les tests
cd backend && ./mvnw test; cd ..
# Une seule classe, ou une seule méthode
cd backend && ./mvnw test -Dtest=AdminEntryIntegrationTest; cd ..
cd backend && ./mvnw test -Dtest='SecurityIntegrationTest#tokenSansSignatureAlgNoneRepond401'; cd ..
# 4. Arrêter les bases de test (et seulement elles)
docker compose stop postgres-test mongo-test
```
Résultat attendu : `Tests run: 237, Failures: 0, Errors: 0, Skipped: 0` et `BUILD SUCCESS`. Rapports détaillés : `backend/target/surefire-reports/`.

### Front
```bash
cd frontend
npm run lint          # ESLint, aucune erreur attendue
npm test              # Vitest, une fois
npm run test:watch    # Vitest en continu, pendant le développement
cd ..
```
Résultat attendu : `Tests 242 passed`.

### CI
Automatique à chaque push : onglet **Actions** du dépôt GitHub, workflow **CI**.

---

## 9. Résultats
| Type | Nombre | Résultat | Date |
|---|---|---|---|
| Unitaires back | 118 | ✅ tous au vert | 30/11/2026 |
| Intégration back | 46 | ✅ | 30/11/2026 |
| Bout en bout et sécurité back | 73 | ✅ | 30/11/2026 |
| **Total back** | **237** | ✅ `BUILD SUCCESS` | 30/11/2026 |
| **Front** (34 fichiers) | **242** | ✅ | 30/11/2026 |
| Lint (ESLint) | — | ✅ aucune erreur | 30/11/2026 |
| `npm audit` (dépendances livrées) | — | ✅ 0 vulnérabilité | 30/11/2026 |
| CI GitHub Actions (`backend`, `frontend`, `docker`) | — | ✅ verte (vérifiée aux étapes 5b et 5d) | 30/11/2026 |
| Recette de la pile de production locale | 13 tests | ✅ | 30/11/2026 |

### Évolution du nombre de tests
| Fin de l'étape | Back | Front |
|---|---|---|
| 1 (API de lecture) | 39 | — |
| 2 (front) | 88 | 139 |
| 3 (comptes) | 169 | 198 |
| 4 (admin) | 228 | 241 |
| 5 (CI, production) | 237 | 242 |

*(Valeurs des bilans de `journal.md`.)*

### Limites connues
- Pas de mesure de **couverture** du code pour l'instant (JaCoCo et la couverture Vitest sont prévus après la mise en ligne, avec SonarCloud).
- Pas de tests de bout en bout **dans un vrai navigateur** (type Playwright) : les parcours complets sont vérifiés à la main (section 7).
- La procédure du **serveur** (`deploiement.md`) n'a pas encore été exécutée : seule `deploy/deploy.sh` a été testée dans ses cas d'erreur, dans un conteneur Debian 13.
