# Plan de tests de Gamebase

Ce qui est testé, comment, et avec quels résultats.
**Au 30/11/2026** : 237 tests back et 242 tests front, tous au vert, lint sans erreur, CI verte.

---

## 1. Stratégie

### Pyramide des tests
| Niveau | Nombre | Outils | Ce qu'il vérifie | Durée |
|---|---|---|---|---|
| Unitaires (back) | 118 | JUnit 5, Mockito, AssertJ | une classe seule, dépendances simulées | quelques secondes |
| Intégration (back) | 46 | `@SpringBootTest`, vraies bases de test | requêtes JPA et MongoDB, contraintes, jeu d'essai, profils | ~1 min |
| Bout en bout et sécurité (back) | 73 | MockMvc avec Spring Security, vrai Tomcat pour le proxy | requête HTTP complète, accès refusés | ~1 min |
| Front | 242 | Vitest, React Testing Library, jsdom, API simulée | pages et composants tels que l'utilisateur les voit | ~20 s |
| Recette manuelle | section 7 | navigateur, `curl`, outils de dev | parcours complets, mobile, production | à chaque sous-étape |

Beaucoup de tests rapides en bas, peu de tests lents en haut : un défaut est trouvé là où c'est le moins cher.

### Règles
- Chaque fonctionnalité arrive avec ses tests, dont au moins un **accès refusé** (401, 403, ou 403 sans CSRF).
- Les tests front cherchent ce que voit l'utilisateur (rôles ARIA, textes, liens), pas les noms des composants : on peut réorganiser le code sans réécrire les tests.
- **Un test de sécurité doit pouvoir échouer** : chaque protection importante a été retirée une fois pour voir son test échouer (log du 403, rôle dans `RequireAuth`, compensation MongoDB, error boundary, purge d'un an, `X-Forwarded-For`).
- Pas de temps réel : une `Clock` est injectée partout où une date compte, les tests utilisent une horloge fixe.
- Les tests nettoient ce qu'ils créent.

---

## 2. Environnements

### Bases de test séparées
Les tests n'utilisent jamais la base de développement.
| | Développement | Tests (local) | Tests (CI) |
|---|---|---|---|
| PostgreSQL | `gamebase-postgres`, port 5432, volume | `gamebase-postgres-test`, port 5433, en mémoire | service `postgres:17`, port 5433 |
| MongoDB | `gamebase-mongo`, port 27017, volume | `gamebase-mongo-test`, port 27018, en mémoire | service `mongo:8`, port 27018 |
| Démarrage | `docker compose up -d` | `docker compose --profile test up -d` | automatique |

- Les bases de test sont vides à chaque démarrage.
- Le profil Spring `test` est imposé par Maven : sans les bases de test, les tests échouent (« Connection refused ») au lieu d'écrire ailleurs. Vérifié : la base de développement est identique avant et après les tests.
- Les tests qui changent de profil gardent `test` (`{"test", "seed"}`), car `@ActiveProfiles` remplace le profil imposé.
- Agent Mockito déclaré au démarrage de la JVM (plus d'avertissement « self-attaching »).

### Front
Ni base ni back : `fetch` est simulé et renvoie les données de `src/testData.js`.

### Intégration continue (`.github/workflows/ci.yml`)
À chaque push et pull request :
| Job | Étapes |
|---|---|
| `backend` | PostgreSQL 17 et MongoDB 8 en services, Java 21, clé JWT générée, `./mvnw verify` |
| `frontend` | `npm ci`, `lint`, `npm audit --omit=dev --audit-level=high`, `test`, `build` |
| `docker` (sur `main` et les PR, si les deux autres passent) | build des images, back non-root, `docker-compose.prod.yml` et `Caddyfile` valides |

Le commit passe au rouge si une étape échoue (vérifié avec un test cassé exprès). Badge « CI » dans le README.
Dependabot propose les mises à jour chaque mois, et celles de sécurité tout de suite ; chacune passe par la CI.

### Pile de production locale
`docker-compose.prod.yml` lancé sur mon PC en `https://localhost` (voir `docs/deploiement.md`).

---

## 3. Tests unitaires du back (118)

| Classe | Nb | Ce qui est vérifié |
|---|---|---|
| `AdminEntryServiceTest` | 12 | ordre des écritures (PostgreSQL puis MongoDB), compensation, verrou optimiste (409), champs modifiés dans le journal, rien d'écrit sans changement |
| `AuthServiceTest` | 15 | inscription (email en minuscules, pseudo unique, même réponse si l'email est pris), connexion (même message et même temps), mot de passe et suppression du compte |
| `EntryServiceTest` | 13 | fiche et liste (PostgreSQL + MongoDB), 404 précis, une seule requête MongoDB par liste, attributs des listes |
| `GameServiceTest` | 11 | ordre des jeux, catégories et filtres en une requête, « Latest character », jeu à venir = 404 |
| `TierListServiceTest` | 9 | tiers et fiches dans l'ordre, 404 |
| `LoginAttemptServiceTest` | 8 | limites (5 par email, 20 par IP), 15 minutes, nettoyage, taille maximale |
| `FavoriteServiceTest` | 6 | ajout idempotent, retrait, état, fiche inconnue, liste en une requête |
| `AuditServiceTest` | 5 | ordre du journal, purge à un an exactement (29 février, log) |
| `ConsistencyServiceTest` | 4 | orphelins, fiches sans document, même slug dans une autre catégorie, log sans slug |
| `JwtServiceTest` | 3 | contenu du token, jamais l'email |
| `EntryDataValidatorTest` | 11 | `data` : `$where` et `a.b` refusés, profondeur, taille, images externes, nombres géants, clé jamais recopiée |
| `PasswordValidatorTest` | 9 | 12 caractères, 72 octets, accents et emojis |
| `EntryControllerTest`, `GameControllerTest`, `TierListControllerTest` | 5 + 4 + 3 | codes HTTP, JSON renvoyé, 400 sur un slug invalide, 404 en ProblemDetail |

## 4. Tests d'intégration du back (46)
Sur les vraies bases de test.
| Classe | Nb | Ce qui est vérifié |
|---|---|---|
| `JpaRepositoryTests` | 22 | requêtes (tri par rareté avec `NULL` à la fin, filtres, favoris) et contraintes de la base, refusées avec leur nom |
| `EntryDetailRepositoryTests` | 5 | documents MongoDB, index unique, projection des clés |
| `DevDataSeederTest` | 16 | relançable sans doublon ni changement d'id, fiche modifiée par l'admin respectée, erreurs claires |
| `SeedProfileTest` | 1 | profil `seed` : pas d'application web, données en base |
| `ProdProfileTest` | 1 | profil `prod` : pas de chargeur |
| `GamebaseApplicationTests` | 1 | démarrage et connexion aux deux bases |

## 5. Tests de bout en bout et de sécurité du back (73)
Requête HTTP complète, avec les vrais filtres de Spring Security.
| Classe | Nb | Ce qui est vérifié |
|---|---|---|
| `SecurityIntegrationTest` | 33 | voir le tableau des failles ci-dessous |
| `AdminEntryIntegrationTest` | 21 | 401 / 403 / 403 sans CSRF sur chaque route, créer → modifier → supprimer, 409, 400, mass assignment, MongoDB en panne, compensation, journal, purge, cohérence |
| `AccountIntegrationTest` | 9 | 401, 403 sans CSRF, changement de mot de passe, mot de passe faux, limite, suppression du compte |
| `FavoriteIntegrationTest` | 7 | 401, 403 sans CSRF, parcours complet, tri, IDOR entre deux comptes, 404, 400 |
| `TrustedProxyIntegrationTest` | 2 | vrai Tomcat : vraie IP derrière le proxy, cookie CSRF `Secure` et `Strict` |
| `UntrustedProxyIntegrationTest` | 1 | vrai Tomcat : `X-Forwarded-For` d'un client ignoré |

### Failles couvertes (OWASP Top 10 2021)
| Faille | Tests |
|---|---|
| A01 Broken Access Control | routes admin refusées (401, 403) ; chaque route admin ; `unUtilisateurNeVoitNiNeModifieLesFavorisDUnAutre` (IDOR) ; `leCorpsNePeutPasDeplacerNiRenommerLaFiche` (mass assignment) |
| A01 — CSRF | `connexionSansTokenCsrfRepond403`, `connexionAvecUnTokenCsrfFauxRepond403`, `csrfResteActifQuandLaRequeteContientUnToken` ; écritures sans token → 403 |
| A02 Cryptographic Failures | `connexionPoseUnCookieSecuriseEtNeRenvoieJamaisLeMotDePasse` ; cookies `Secure` hors `dev` |
| A03 Injection | `EntryDataValidatorTest` (`$where`, `a.b`, `${1+1}{evil}`) ; image externe ; slugs invalides → 400 |
| A04 Insecure Design | verrou optimiste ; taille et profondeur de `data` ; table des tentatives bornée ; un visiteur ne bloque pas tout le monde |
| A05 Security Misconfiguration | Actuator limité à `health` sans détail ; 500 sans détail ; cookie expiré sans effet ; pas de jeu d'essai en `prod` |
| A07 Authentication Failures | token modifié, autre clé, `alg: none`, expiré, ancienne version, compte supprimé → 401 ; 6ᵉ essai → 429 ; `X-Forwarded-For` ne contourne pas la limite ; même message pour un email inconnu |
| A08 Data Integrity Failures | MongoDB en panne → rien dans PostgreSQL ; transaction annulée → document remis ; orphelin détecté |
| A09 Logging Failures | `refusAdminEcritsDansLesLogs`, `refusHorsAdminPasEcritsDansCeLog` ; journal d'audit dans la même transaction |
| RGPD | suppression réelle du compte ; purge à un an ; vraies durées dans la Privacy Policy (test front) |

## 6. Tests du front (242, dans 34 fichiers)
| Fichiers | Nb | Ce qui est vérifié |
|---|---|---|
| `pages/EntryPage.test.jsx` | 36 | les 4 modèles de fiches, sections conditionnelles, sliders, onglets, « Last updated », 404, error boundary |
| `pages/CategoryPage.test.jsx` | 19 | recherche, filtres combinés et remis à zéro, forme des cartes, catégorie inconnue sans appel |
| `pages/LoginPage.test.jsx` | 18 | règles des champs, erreurs du serveur, retour sur la page demandée sans redirection ouverte |
| `pages/TierListPage.test.jsx` | 13 | ordre des tiers, filtre « Highlight », accessibilité |
| `pages/AdminPage`, `AdminEntryPage`, `AdminCategoryPage` | 12 + 11 + 5 | un USER voit la 404 sans appel, corps exact avec CSRF, JSON invalide bloqué, 400 et 409, suppression en deux temps, journal, cohérence |
| `pages/AccountPage`, `FavoritesPage` | 10 + 6 | compte et favoris |
| `pages/GamePage`, `HomePage`, `GuidesPage`, `LegalPages` | 8 + 5 + 1 + 6 | pages du site, cookies et durées des pages légales |
| `authRules.test.js`, `adminRules.test.js` | 12 + 10 | règles des formulaires |
| `api/client.test.js` | 6 | erreurs en `ApiError`, token CSRF recopié |
| `images.test.js` | 6 | images présentes, aucune inutilisée, versions réduites |
| composants | 54 | liens actifs, menu mobile, onglets au clavier, bouton favori |
| `text.test.js`, `gameLinks.test.js` | 5 + 4 | dates, stats, ordre des rubriques |

Qualité : ESLint (`npm run lint`), sans erreur.

---

## 7. Tests manuels (recette)

### 7.1 Méthode
À la fin de chaque sous-étape, vérification dans le navigateur, sur ordinateur et en mode téléphone. Notée dans le plan de l'étape et dans `journal.md`.

### 7.2 Parcours vérifiés (développement)
| Parcours | Résultat attendu | Où c'est noté |
|---|---|---|
| Accueil → jeu → liste → filtres → fiche → fiche liée | contenus de la maquette, filtres combinés | `plan-etape-2.md` |
| Responsive (< 792 px) | burger plein écran, une colonne | `plan-etape-2.md` |
| Inscription, connexion, déconnexion | cookie `HttpOnly`, retour sur la page demandée | `plan-etape-3.md` |
| Favoris | ajout, liste groupée, retrait ; 401 visiteur | `plan-etape-3.md` |
| Changement de mot de passe | autres appareils déconnectés | `plan-etape-3.md` |
| Suppression du compte | compte et favoris supprimés | `plan-etape-3.md` |
| Admin : créer, modifier (409 entre deux onglets), supprimer | journal, « Last updated » | `plan-etape-4.md` |
| Admin : refus | 404 visiteur et USER, log du 403 | `plan-etape-4.md` |
| Cohérence | orphelin créé, détecté, corrigé | `plan-etape-4.md` |
| Performance | Lighthouse mobile sur 5 pages | `journal.md`, `docs/audits/` |

### 7.3 Recette de la pile de production (`https://localhost`)
| Test | Résultat attendu | Obtenu |
|---|---|---|
| `dcp ps` | bases et back `healthy`, seul Caddy publie des ports | ✅ |
| Inscription, connexion, cookies | `Secure`, `HttpOnly`, `Strict` | ✅ |
| Console du navigateur | aucune erreur CSP | ✅ |
| `curl -skI https://localhost/` | 7 en-têtes de sécurité, sans `Server` ni doublon | ✅ |
| `curl -sI http://localhost/` | 308 vers HTTPS | ✅ |
| `/actuator/health` de l'extérieur | la page du site, pas le JSON | ✅ |
| Corps de 600 Ko vers `/api` | 413 | ✅ |
| `dcp exec backend id` | `uid=100(app)` | ✅ |
| Compte PostgreSQL du back | pas super-utilisateur | ✅ |
| Compte MongoDB du back | seulement la base gamebase | ✅ |
| 21 échecs de connexion | vingt 401 puis 429, vraie IP dans les logs | ✅ |
| Profil `seed`, deux fois | 110 fiches, mêmes ids | ✅ |
| Sauvegarde, `down -v`, restauration | mêmes nombres, 0 orphelin | ✅ |

### 7.4 Recette en production
À faire à la mise en ligne : `docs/deploiement.md`, section 19 « Vérifications en production ».

---

## 8. Lancer les tests
Git Bash, depuis la racine du projet.

### Back
```bash
# Variables TEST_* dans .env (une fois), voir .env.example
docker compose --profile test up -d
cd backend && ./mvnw test; cd ..
# Une classe, ou une méthode
cd backend && ./mvnw test -Dtest=AdminEntryIntegrationTest; cd ..
cd backend && ./mvnw test -Dtest='SecurityIntegrationTest#tokenSansSignatureAlgNoneRepond401'; cd ..
# Arrêter seulement les bases de test
docker compose stop postgres-test mongo-test
```
Attendu : `Tests run: 237, Failures: 0, Errors: 0` et `BUILD SUCCESS`. Rapports : `backend/target/surefire-reports/`.

### Front
```bash
cd frontend
npm run lint
npm test
npm run test:watch    # en continu pendant le développement
cd ..
```
Attendu : `Tests 242 passed`.

### CI
Automatique à chaque push : onglet Actions du dépôt, workflow CI.

---

## 9. Résultats
| Type | Nombre | Résultat | Date |
|---|---|---|---|
| Unitaires back | 118 | ✅ | 30/11/2026 |
| Intégration back | 46 | ✅ | 30/11/2026 |
| Bout en bout et sécurité back | 73 | ✅ | 30/11/2026 |
| **Total back** | **237** | ✅ `BUILD SUCCESS` | 30/11/2026 |
| **Front** (34 fichiers) | **242** | ✅ | 30/11/2026 |
| ESLint | — | ✅ | 30/11/2026 |
| `npm audit` | — | ✅ 0 vulnérabilité | 30/11/2026 |
| CI (`backend`, `frontend`, `docker`) | — | ✅ | 30/11/2026 |
| Recette production locale | 13 | ✅ | 30/11/2026 |

### Évolution du nombre de tests
| Fin de l'étape | Back | Front |
|---|---|---|
| 1 (API de lecture) | 39 | — |
| 2 (front) | 88 | 139 |
| 3 (comptes) | 169 | 198 |
| 4 (admin) | 228 | 241 |
| 5 (CI, production) | 237 | 242 |

### Limites connues
- Pas encore de mesure de couverture (JaCoCo, Vitest et SonarCloud prévus après la mise en ligne).
- Pas de tests dans un vrai navigateur (Playwright) : les parcours sont vérifiés à la main.
- La procédure du serveur n'a pas encore été exécutée ; seul `deploy.sh` a été testé dans un conteneur Debian 13.
