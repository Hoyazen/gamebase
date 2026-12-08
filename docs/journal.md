# Journal de projet

## Étape 1 : bases de données, squelette du back et API de lecture (terminée)

### Docker : PostgreSQL et MongoDB
- `docker-compose.yml` lance **PostgreSQL 17** (jeux, fiches, comptes, favoris, tier lists) et **MongoDB 8** (détails des fiches, dont la forme change selon le jeu).
- Volumes nommés : les données survivent à l'arrêt des conteneurs.
- Ports ouverts sur `127.0.0.1` seulement.
- Identifiants dans `.env`, jamais commité ; le dépôt a `.env.example`.
- Pourquoi Docker : tout le monde (moi, la CI, le jury) lance les mêmes versions avec une commande.

### Squelette Spring Boot
- Maven, Java 21 : webmvc, JPA + PostgreSQL, Flyway, MongoDB, Bean Validation, JUnit 5, Mockito.
- `application.properties` lit le même `.env` que Docker (`spring.config.import`) : aucun mot de passe dans le code.
- `ddl-auto=validate` : Hibernate ne crée jamais les tables, c'est Flyway qui le fait, avec un historique versionné.
- `open-in-view=false` : les requêtes restent dans les services.
- Maven Wrapper : la même version de Maven partout, même sans Maven installé.

### Passage à Spring Boot 4.2
La branche 3.5 ne reçoit plus de correctifs gratuits depuis mi-2026. Au stade du squelette, la migration ne coûtait presque rien.
Ce qui change pour ce projet :
1. Un starter par technologie : `flyway-core` seul ne lance pas Flyway, il faut `spring-boot-starter-flyway` ; `starter-web` devient `starter-webmvc`.
2. MongoDB se règle avec `spring.mongodb.*`.
3. Tests : `@MockitoBean` remplace `@MockBean` ; `@WebMvcTest` demande `spring-boot-starter-webmvc-test`.
4. Jackson 3 (package `tools.jackson`).
5. Spring Security 7 : configuration en lambdas uniquement.

### Migration V1 : les 7 tables
- `games`, `categories`, `entries`, `users`, `favorites`, `tier_lists`, `tier_list_items`.
- **Un slug n'est unique que dans sa catégorie** : la catégorie est donc dans l'URL de l'API et dans les documents MongoDB.
- `ON DELETE RESTRICT` entre jeu, catégories, fiches et tier lists (une erreur ne peut pas effacer un jeu en cascade) ; `CASCADE` pour les favoris et les éléments de tier list.
- `CHECK` : rôle, tier, rareté et position positives, au moins un moyen de connexion.
- Contraintes nommées (`pk_`, `fk_`, `uq_`, `chk_`, `idx_`) : l'erreur PostgreSQL dit quelle règle est violée.

#### Index sur les clés étrangères
PostgreSQL n'indexe pas les clés étrangères, alors qu'elles servent aux recherches et aux suppressions (`CASCADE`, `RESTRICT`). Un index `(a, b)` sert aussi pour `a` seul : on n'ajoute un index que si la clé n'est en tête d'aucune clé primaire ni d'aucun UNIQUE.

| Clé étrangère | Index utilisé |
|---|---|
| `categories.game_id` | `uq_categories_game_slug` |
| `entries.category_id` | `uq_entries_category_slug` |
| `favorites.user_id` | `pk_favorites` |
| `favorites.entry_id` | `idx_favorites_entry` (ajouté) |
| `tier_lists.game_id` | `idx_tier_lists_game` (ajouté) |
| `tier_list_items.tier_list_id` | `uq_tier_list_items_list_entry` |
| `tier_list_items.entry_id` | `idx_tier_list_items_entry` (ajouté) |

Trois index seulement : un index en trop ralentit les écritures.

### Migration V2 : descriptions et ordre des catégories
Ajoute `games.description`, `categories.description`, `image` et `position`.
**Pourquoi une V2 plutôt que modifier V1** : Flyway garde une somme de contrôle de chaque migration et refuse de démarrer si un fichier appliqué a changé. V1 était commitée, donc peut-être déjà appliquée ailleurs. Règle : **on ne modifie plus une migration partagée, on en ajoute une.**
`position` : `NOT NULL DEFAULT 0` (les lignes existantes restent valides), sans UNIQUE (sinon échanger deux positions violerait la contrainte), tri par position puis id.

### API de lecture
- `GET /api/games`, `/api/games/{game}`, `/api/games/{game}/{category}`, `/api/games/{game}/{category}/{slug}`.
- Couches respectées, seuls des DTO (records) sortent.
- Erreurs ProblemDetail : 404 qui dit ce qui manque, 400 si un slug est mal formé.
- Une fiche sans document MongoDB renvoie `data: {}` : elle existe, son détail est vide.

### Jeu d'essai
- `DevDataSeeder` lit un JSON par jeu et remplit les deux bases : une fiche n'est écrite qu'à un endroit, les bases ne peuvent pas se contredire.
- Profil `dev` seulement.
- Upsert par slug : relançable sans doublon, ids inchangés. Tout effacer puis recréer aurait supprimé les favoris par cascade.

### Bilan de l'étape 1
| Élément | Détail |
|---|---|
| Environnement | PostgreSQL 17, MongoDB 8, `.env`, Maven Wrapper |
| Base relationnelle | 7 tables, V1 et V2, 27 contraintes nommées, 3 index |
| Base NoSQL | `entry_details`, index unique (game, category, slug) |
| API | 4 routes de lecture, DTO, 404/400 ProblemDetail |
| Jeu d'essai | Silver Palace : 5 catégories, 110 fiches |
| Tests | 39 |

**Ce que j'en retiens**
- Vérifier les noms de Spring Boot 4 dans les jars : les exemples en ligne sont souvent pour la 3.
- Des contraintes sans nom donnent des erreurs illisibles (`users_check`).
- J'avais oublié l'index de `tier_lists.game_id`, repéré avec `\d tier_lists`.
- En arrêtant l'appli juste après « Started », j'ai coupé le jeu d'essai : ça a au moins prouvé le rollback.
- Accents mal affichés dans la console Windows : vérifier les octets en base avant de corriger.

**Limites** : tests sur la base de développement (corrigé en 5a), pas encore de Spring Security (étape 3).

## Étape 2 : front React (terminée)

### Mise en place
- React + Vite (JavaScript), React Router 8, Vitest + React Testing Library, ESLint (à la place d'oxlint). `fetch` pour l'API, CSS simple.
- Proxy Vite : `/api` transmis au back, une seule origine, pas de CORS en développement.

### Images
- Un personnage a trois images : l'icône dans `entries.image`, la card et la full dans `data.images`. Le `_` sépare le slug de la variante.
- 166 images déplacées avec `git mv` (historique gardé), renommées selon les slugs, dossiers mis à plat (le chemin se calcule depuis le slug seul).
- Un script a d'abord calculé les déplacements à blanc : il a révélé des sous-dossiers que je n'avais pas vus.
- `images.test.js` vérifie que chaque image attendue existe et qu'aucune n'est inutilisée.

### Page 1 : page d'un jeu
- **V3** : `entries.release_date`. `GET /api/games/{game}` renvoie `latestCharacter` (date la plus récente).
- `api/client.js` est le seul endroit qui appelle `fetch` et transforme les erreurs en `ApiError`.
- `GameLayout` charge le jeu une fois et le donne aux pages (`<Outlet context>`).
- Composants communs : `AppShell`, `Sidebar`, `BurgerButton`, `HeaderIcons`, `GameNav`, `TopBar`, `Footer`, `CommunityStrip`, `SectionHeading`, `CategoryTile`, `RarityBadge`, `LatestCharacter`. Couleurs dans `tokens.css`, règles communes dans `global.css`.
- Ordre des rubriques calculé dans `gameLinks.js`, lien actif avec `NavLink` (`aria-current`).
- **Largeur : écart volontaire avec la maquette.** Son `max-width: 1240px` est invisible sur l'écran de 1440px de la maquette, mais laisse ~220px vides de chaque côté en 1920px. Le contenu prend toute la largeur ; les blocs de texte gardent leur limite.

### Page 2 : liste des armes
- **V4** : `categories.intro`, `categories.item_name`, `entries.short_name`. Ce sont des textes de jeu : ils vont en base.
- Tri par rareté décroissante puis nom ; `default_null_ordering=last` met les fiches sans rareté à la fin.
- `CategoryPage` sert pour toutes les catégories ; catégorie inconnue → 404 sans appel.
- Filtrage dans le navigateur : quelques dizaines de fiches, pas d'appel à chaque lettre.
- Filtre de rareté calculé depuis les données, caché s'il n'y a qu'une rareté.
- Hook `useApiData(path)` : chargement et annulation écrits une seule fois.
- Image par défaut : logo estompé si l'image manque.

### Page 3 : fiche d'une arme
- **V5** : `games.notice` (avertissement en haut des fiches), texte du jeu en base.
- `EntryPage` charge la fiche et choisit le modèle de sa catégorie.
- Composants : `EntryHero`, `TagBadge`, `Note`, `StatGrid`, `AnchorSlider`, `DetailSection`.
- Chaque section n'apparaît que si ses données existent.
- **`attributes` dans les listes** : les valeurs simples du premier niveau de `data`, en **une requête MongoDB par catégorie** (38 armes = 1 requête au lieu de 38, pas de N+1, vérifié par Mockito).
- « Related weapons » : même identité, groupées par rareté.
- `ScrollToTop` : React Router ne remonte pas la page tout seul.

### Page 4 : artefacts, epiphanies, catalysts
**Règle : les réglages d'affichage sont des données, pas du code.** Un objet slug → forme de carte dans le front aurait obligé à modifier le code pour chaque jeu.
- **V6** : `card_style` (`card`, `contain`, `tile`, avec CHECK) et `has_details` (false pour les catalysts, sans fiche : leurs cartes ne sont pas des liens).
- `data.summary` facultatif pour les cartes horizontales ; `attributes` accepte les textes traduits `{ en }`.
- `EntryTile` (carte horizontale) ; `EntryCard` reçoit `contain`.
- Écarts : rareté affichée sur les epiphanies (cohérence avec les armes), catalysts en 76px au lieu de 72px.

### Page 5 : liste des personnages
- **V7** : `card_style` accepte `portrait` (la CHECK est supprimée puis recréée, V6 n'est jamais retouchée).
- Table **`category_filters`** (attribut, libellé, dossier d'icônes, position). Une table plutôt qu'une colonne `'element,role'` (première forme normale). Une seule requête pour les filtres de tout le jeu.
- `attributes` garde les valeurs simples et les **objets plats** (`summary`, `images`).
- Front : un `FilterGroup` par filtre lu en base, état dans un seul objet, filtres combinés, deuxième clic = désélection.
- Écarts : seuls les éléments utilisés sont affichés (pas Ferrugo), icônes de rôle en 24px.

### Page 6 : fiches epiphany et artefact
- **Refactorisation d'abord** : `EffectPanel`, `LoreSection`, `UsedBySection`, `RelatedSection` sortis de la fiche arme. Les 10 tests de la fiche arme passent **sans modification** : ils testent ce que voit l'utilisateur, pas les noms des composants.
- `EpiphanyDetail`, `ArtefactDetail`, options ajoutées aux composants existants (`imageStyle`, `fluid`, `variant`…), `PieceStats` avec slider de niveaux.
- Le niveau de l'epiphany (`"level": 70`) est une donnée.

### Page 7 : fiche d'un personnage
Trois sous-étapes vérifiées une par une : en-tête et onglets, Profile, autres onglets.
- Jeu d'essai : `alias` (« Ashley »), `levelStats` avec les libellés dans les données, `skillLevel`.
- `Tabs` et `TabPanel` accessibles au clavier ; `LevelStats`, `SkillCard`, `PsycheCard`.
- Badges d'élément et de rôle construits depuis `category_filters`.
- Review, Build, Teams : `ComingSoon`, plutôt qu'inventer une critique.

### Page Guides
`ComingSoon` dans un `PageHero`. Route fixe `guides`, préférée par React Router à `:category`.

### Page 8 : accueil
- **V8** : `games.coming_soon` (carte grisée, 404 sur l'API) et `games.tagline`. Tri : jeux disponibles d'abord, puis par nom.
- `genshin-impact.json` ajouté **sans une ligne de code**.
- `SiteLayout` et `SiteNav` (sidebar des jeux), `GameCard`.
- Bouton cassé de la maquette remplacé par « Create account ».
- `useScrollToHash` : React Router ne descend pas vers une ancre tout seul.

### Page 9 : tier list
- **V9** : `tier_lists.intro`, `tier_lists.patch`, table `tier_list_tiers` (libellé et description de chaque tier, propres au jeu).
- Enum `Tier` en `EnumType.STRING` : l'ordre de l'enum donne l'affichage (sinon A, B, C, D, S, SSS), et ajouter un tier ne décale rien.
- `@EntityGraph` : fiches et catégories en une requête.
- `/{game}/tier-list` passe avant `/{game}/{category}` (Spring préfère un segment fixe).
- `hasTierList` : le lien n'apparaît que si le jeu a une tier list, juste après la première catégorie.
- Jeu d'essai : tiers et fiches **remplacés** à chaque chargement ; `flush()` après la suppression, car Hibernate envoie les INSERT avant les DELETE et la contrainte UNIQUE refusait le nouveau « SSS ». Erreur claire si un slug est inconnu.
- Front : `TierRow`, `TierCard`, « Highlight » pâlit les cartes ; couleurs avec `color-mix` ; `formatDate` en UTC (sinon l'Amérique voit la veille).

### Page 10 : login (affichage)
- Onglet dans l'adresse (`?tab=signup`), `replace` pour ne pas remplir l'historique.
- `Tabs` réutilisés, `AccountBenefits`, `FormField`.
- Pas de lien mort : Discord désactivé, pages pas encore créées en texte.

### Liste des jeux chargée une seule fois
`GET /api/games` était appelé par `SiteLayout` et par le footer, puis encore à chaque changement de mise en page.
Un **contexte React** fournit une valeur à tout ce qui est affiché dedans, sans la passer par les props : `createContext`, un fournisseur (`GamesProvider`), un hook (`useGames`). `GamesProvider` est autour de toutes les routes, il n'est jamais recréé.
Le test vérifie un seul appel en changeant de mise en page ; avec l'ancien footer, il échoue (2 appels).

### Test instable de l'ancre `/#games`
React affiche la section, puis exécute les effets un peu plus tard quand la machine est chargée. Le test attend maintenant avec `waitFor`.

### Audit Lighthouse et performance
Mobile, version de production. Rapports dans `docs/audits/avant/`, `apres/`, `final/`.

**Causes trouvées** : pas de `robots.txt` (SEO 92), images bien trop grandes (fond de 695 Ko, epiphanies de 512px affichées en 177px…), page qui saute pendant le chargement (CLS 0,76 et 0,91), police Google bloquante, tout le JavaScript dans un seul fichier.

| Problème | Correction |
|---|---|
| pas de `robots.txt` | `public/robots.txt` |
| images trop lourdes | `npm run images` (`sharp`, dépendance de développement) : `.320w` pour les cartes, `.640w`/`.1024w` avec `srcset` pour l'artwork, `.960w`/`.128w` pour les fonds, `.128w` pour le logo |
| CLS | `align-content: flex-start` et `loading-space` (place réservée) |
| police bloquante et IP envoyée à Google | Inter Tight hébergée par le site, un fichier variable de 44 Ko |
| JavaScript inutile | une page = un fichier (`React.lazy`) |
| fond du hero découvert tard | `HeroBackground` : `<img>` avec `fetchPriority="high"` et `srcset` |

- Convention `<fichier>.<largeur>w.webp`, la base garde l'original, `resizedImage()` calcule le chemin.
- Piège : une image plus petite que la cible devenait plus lourde une fois réencodée ; le script copie alors l'original.

| Page | Performance (avant → après → final) | CLS |
|---|---|---|
| Accueil | 77 → 77 → 84 | 0 |
| Page jeu | — → — → 91 | 0 |
| Personnages | 72 → 86 → 93 | 0 |
| Fiche Cinderella | 87 → 96 → — | 0 |
| Tier list | 48 → 81 → 86 | 0,91 → 0 |
| Epiphanies | 46 → 89 → 94 | 0,76 → 0 |

Accessibilité, bonnes pratiques et SEO : 100 partout.

**Fausses alertes, trouvées en mesurant**
- Speed Index de 18,4 s : la fenêtre était en arrière-plan, le navigateur ne dessinait rien. Refait au premier plan : 1,4 s.
- `cinderella_full` chargé 3 fois : l'émulation mobile de DevTools a été activée après le chargement.

**Dernières corrections** : `srcset` de « Latest character » (avec le zoom ×1,9 compté dans `sizes`, sinon l'image était floue), bannière de la sidebar, cartes de l'accueil et vignettes en version réduite.

**Test instable** : le premier test de chaque fichier de page échouait sous charge. Mesure : jusqu'à 1 160 ms avant l'affichage, `findBy` attend 1 s. Ce n'était pas `React.lazy` comme je le pensais. `asyncUtilTimeout: 5000` : 0 échec sous la même charge.

### Bilan de l'étape 2
| Élément | Détail |
|---|---|
| Pages | 10 pages de la maquette + Guides et 404 |
| Pages génériques | une `CategoryPage`, une `EntryPage` qui choisit son modèle |
| Composants | une quarantaine, un par élément répété |
| Back | V3 à V9, route de tier list, `attributes`, `category_filters` |
| Jeu d'essai | Silver Palace complété, Genshin Impact à venir |
| Tests | 139 front, 88 back |

**Choix importants**
- **Un nouveau jeu = des données, pas du code** : cartes, filtres, textes, tier list viennent de la base. Preuve : Genshin Impact ajouté sans code.
- Une migration par besoin, jamais de modification.
- Pages génériques : 2 au lieu de 9.
- Pas de N+1 : une requête par catégorie, une pour les filtres, `@EntityGraph`.
- Un seul point d'appel à l'API.
- Pas de donnée inventée, pas de lien mort.

**Écarts avec la maquette**
| Écart | Raison |
|---|---|
| Contenu sur toute la largeur | ~220px vides en 1920px |
| Rareté sur les epiphanies | cohérence avec les armes |
| Quelques tailles (76px, 24px, 200px) | différences presque invisibles |
| Pas de Ferrugo | boutons tirés des données |
| Effet des armes en texte simple | plus simple pour l'admin |
| « Type Character » | la maquette répétait le titre |
| Review « Coming soon » | la maquette n'a que des textes de remplacement |
| « Create account » sur l'accueil | bouton cassé dans la maquette |
| Pas de double trait en bas de la tier list | le cadre en a déjà un |
| Discord grisé | état non dessiné |

**Ce que j'en retiens**
- Poser une règle simple tôt évite de la rediscuter à chaque page.
- Découper les grosses pages en sous-étapes trouve les problèmes tôt.
- Mesurer avant de corriger : deux alertes étaient fausses, et le test instable n'avait pas la cause que je croyais.
- Un score Lighthouse varie de quelques points : on compare des écarts nets.

## Étape 3 : comptes utilisateurs (terminée)
Plan et décisions dans `plan-etape-3.md`.

### 3a : inscription, connexion et sécurité (back)
| Route | Accès | Réponse |
|---|---|---|
| `GET /api/auth/csrf` | public | 204 + cookie `XSRF-TOKEN` |
| `POST /api/auth/register` | public + CSRF | 201, 400, 409 (pseudo pris) |
| `POST /api/auth/login` | public + CSRF | 200 + cookie, 401, 429 |
| `POST /api/auth/logout` | public + CSRF | 204 |
| `GET /api/me` | connecté | pseudo, email, rôle, date |
| `/api/admin/**` | ADMIN | règle testée dès maintenant |

**V10** : `token_version`, email en minuscules vérifié par la base, index unique sur `lower(username)` (une contrainte UNIQUE n'accepte pas d'expression).

**Fonctionnement**
1. Le front demande un token CSRF, puis envoie email et mot de passe.
2. `AuthService` vérifie la limite des tentatives, puis BCrypt.
3. `JwtService` signe un JWT HS256 (`sub`, `role`, `ver`, `iat`, `exp`, pas d'email), dans un cookie `HttpOnly`, `SameSite=Strict`, 7 jours.
4. À chaque requête : signature, algorithme, expiration, puis `TokenVersionConverter` relit le compte (supprimé, version ou rôle changé → refus).

**Choix**
- 7 jours sans refresh token, car `token_version` permet de tout révoquer (une requête de plus par appel).
- Mot de passe : 12 caractères minimum (CNIL, 50 bits avec limite des tentatives), 72 **octets** maximum (limite de BCrypt).
- Énumération : même message et même temps (BCrypt sur un hash factice) ; inscription avec un email pris → même 201, rien n'est créé.
- Limite des tentatives en mémoire : 5 par email, 20 par IP, 15 minutes ; table bornée (refuse plutôt que de désactiver la protection) ; IP par `getRemoteAddr()` seulement ; `Clock` injectée.
- Cookie expiré ignoré sur les routes publiques, sinon tout le site répondrait 401.
- Clé JWT vérifiée au démarrage.
- `Secure` vrai par défaut, faux seulement en `dev`.

**Difficultés**
- **Le support JWT désactive le CSRF** quand une requête porte un token. Avec un cookie, c'est faux. Trouvé dans le code compilé de `OAuth2ResourceServerConfigurer`, règle remise dans `SecurityConfig`. Sans la correction, le test échoue (405 au lieu de 403).
- `csrf()` de spring-security-test change le stockage du token pour les tests suivants : les tests suivent le vrai parcours, la dépendance n'est pas ajoutée.
- Plusieurs `Set-Cookie` : `header().string()` ne lit que le premier.

**Tests** : 142 back (validateur, limite des tentatives, JWT, `AuthService`, 24 tests de sécurité : 401, 403, tokens falsifiés, `alg: none`, 429…).
`cookies.txt` (tests curl, contient un token) ajouté au `.gitignore`.

### 3b : formulaires branchés (front)
- `UserProvider` appelle `GET /api/me` une fois ; 401 = visiteur. Le front ne voit jamais le token.
- `sendJson` envoie le token CSRF (le demande s'il manque) ; erreurs par champ dans `ApiError`.
- `LoginPage` : mêmes règles que le back avant l'envoi (`authRules.js`), erreurs sous les champs (`aria-describedby`, `aria-invalid`), message général (`role="alert"`).
- Retour à la page d'origine (`state.from`, écrit par notre code, jamais l'URL : pas de redirection ouverte), sinon `/account`.
- `RequireAuth` attend la réponse de `/api/me` ; confort seulement.
- « Remember me » retiré.
- Erreurs en rouge doux `#F07A7A` (7,2:1) : l'orange était déjà la couleur du focus.

**Tests** : 168 front. Le test de `state.from` échoue si on force `/account`.

### 3c : favoris
| Route | Réponse |
|---|---|
| `GET /api/me/favorites` | la liste |
| `GET /api/me/favorites/{game}/{category}/{slug}` | `{ favorite }`, 404 si fiche inconnue |
| `PUT …` | 204, idempotent |
| `DELETE …` | 204, idempotent |

- Clé composée `FavoriteId`, `@MapsId`.
- Utilisateur toujours lu dans le token : pas de route avec un id (IDOR), testé entre deux comptes.
- PUT/DELETE : un double clic ne crée pas deux favoris.
- Liste en une requête (`JOIN FETCH`) au lieu de 61 pour 20 favoris.
- `FavoriteButton` : `aria-pressed`, nom fixe, état changé **après** la réponse (le test échoue sinon) ; visiteur → `/login`.
- Page « My favorites » groupée par jeu et catégorie.

**Tests** : 155 back, 180 front.

### 3d : espace compte et RGPD
| Route | Corps | Réponse |
|---|---|---|
| `PUT /api/me/password` | `{ currentPassword, newPassword }` | 204 + nouveau cookie ; 400 ; 429 |
| `DELETE /api/me` | `{ password }` | 204, cookie effacé ; 400 ; 429 |

- Mot de passe actuel redemandé (ordinateur resté ouvert, cookie volé), compté dans la limite des tentatives.
- Mauvais mot de passe → 400 sous le champ, pas 401 : la personne est connectée.
- `changePassword` change le hash et `token_version` ensemble : les autres appareils sont déconnectés, celui-ci reçoit un nouveau cookie.
- Suppression réelle (RGPD art. 17), favoris en cascade, log avec l'id seulement.
- Mot de passe dans le corps, même pour `DELETE` (une URL finit dans les logs).
- Front : changement de mot de passe, suppression en deux temps, bouton rouge à contour.
- Pages Terms, Privacy Policy, Legal notice ; valeurs à compléter dans `legalInfo.js`, affichées `[À COMPLÉTER]` tant qu'elles manquent. Pas de bandeau : deux cookies strictement nécessaires (art. 82).
- Tableau des cookies en cartes sous 640px, en gardant la structure de tableau pour le lecteur d'écran (rôles ARIA, en-tête masqué et pas supprimé).

**Tests** : 169 back, 198 front. Sans `tokenVersion++`, le test de déconnexion échoue.

### Bilan de l'étape 3
| Faille | Mesures |
|---|---|
| A01 | refus par défaut, CSRF, utilisateur lu dans le token (IDOR), pas de redirection ouverte |
| A02 | BCrypt, JWT HS256 avec clé ≥ 256 bits vérifiée |
| A03 | requêtes paramétrées, slugs validés, token en `HttpOnly` |
| A04 | pas d'email dans le token, règles revérifiées par le back, table bornée |
| A05 | `Secure` par défaut, CORS limité, erreurs sans détail |
| A07 | 12 caractères / 72 octets, limite des tentatives, anti-énumération, `token_version`, mot de passe redemandé |
| A08 | algorithme imposé, tokens falsifiés refusés |
| A09 | échecs logués, jamais le mot de passe |

**Pièges** : CSRF désactivé par le support JWT, `csrf()` des tests, plusieurs `Set-Cookie`, 72 octets et pas 72 caractères, cookie expiré qui cassait le site, orange qui cachait les erreurs, 400 et pas 401 dans l'espace compte, tableau qui défilait sur téléphone.
**Tests** : 169 back, 198 front. Chaque protection clé a été retirée une fois pour voir son test échouer.

## Étape 4 : espace d'administration des fiches (terminée)
Plan et décisions dans `plan-etape-4.md`.

### 4a : premier admin et accès
- Aucune route ne change un rôle : inscription, puis `promote-admin.sql` dans le conteneur. Il faut déjà avoir accès au serveur.
- Email passé en variable `psql` (`:'email'`), pas de SQL concaténé.
- `token_version` augmentée : reconnexion obligatoire. `demote-admin.sql` fait l'inverse.
- Refus sur `/api/admin/**` logués en `WARN` avec l'id et l'IP (`SecurityConfig.ADMIN_ROUTES` sert à la règle et au log).
- `RequireAuth role="ADMIN"` ; un non-ADMIN, visiteur compris, voit la 404 (une redirection vers `/login` révélait la page). Le 403 du back protège.

**Tests** : 174 back (scripts SQL exécutés sur la vraie base, log vérifié), 204 front.

### 4b : écriture des fiches (back)
| Route | Réponse |
|---|---|
| `GET /api/admin/games/{game}/{category}/{slug}` | la fiche avec `version` et `data` |
| `POST /api/admin/games/{game}/{category}` | 201 ; 400 ; 404 ; 409 |
| `PUT …/{slug}` | 200 ; 400 ; 404 ; 409 |
| `DELETE …/{slug}` | 204 ; 404 |

**V11** : `updated_at` sans `DEFAULT`, `version`, table `audit_events` (`user_id` en `SET NULL`, `entry_id` sans clé étrangère).

**PostgreSQL décide, MongoDB suit**
- Création, modification : ligne et audit avec `saveAndFlush`, puis MongoDB. Si MongoDB échoue, Spring annule PostgreSQL.
- Compensation enregistrée après une écriture MongoDB réussie (`TransactionHooks.afterRollback`) : si PostgreSQL annule, l'ancien document est remis ou supprimé.
- Suppression : MongoDB **après** le commit ; au pire un orphelin invisible.
- Échecs en `ERROR` avec les trois slugs.
- `TransactionHooks` à part, pour que les tests unitaires la remplacent par un mock.

**Autres choix**
- `EntryCreateRequest` (slug) et `EntryUpdateRequest` (version) : le slug ne peut pas changer.
- Verrou optimiste : comparaison de la version (409), et `@Version` pour deux enregistrements simultanés.
- Rien de changé = rien d'écrit.
- `AuditService.record` en `Propagation.MANDATORY` : jamais hors transaction.
- `@ValidEntryData` : pas de `$` ni de `.`, 10 niveaux, ~100 000 caractères, images contrôlées ; la clé refusée n'est jamais recopiée (Bean Validation interprète `{…}` et `${…}`).
- Le seeder ne touche pas une fiche modifiée par l'admin.

**Difficultés**
- Avec des contraintes sur les `@PathVariable` **et** un `@Valid @RequestBody`, Spring lance `HandlerMethodValidationException` : les erreurs arrivaient sans leur champ. `GlobalExceptionHandler` les range par champ.
- MockMvc relance les exceptions non gérées : gestionnaire général qui répond 500 avec un message fixe.
- Messages de Bean Validation traduits selon la machine : les tests vérifient le champ.
- Commit qui échoue simulé avec `setRollbackOnly` ; MongoDB en panne avec `@MockitoSpyBean`.

**Limite** : la taille de `data` est vérifiée après lecture du JSON (corrigé en 5d par la limite de 512 Ko dans Caddy).
**Tests** : 213 back. Sans l'enregistrement de la compensation ou le `return` du seeder, les tests échouent.

### 4c : formulaires (front)
| Adresse | Contenu |
|---|---|
| `/admin/:game/:category` | tableau, recherche, « New entry » |
| `/admin/:game/:category/new` | formulaire vide, « Copy structure from… » |
| `/admin/:game/:category/:slug/edit` | formulaire rempli, suppression |

- Un seul `EntryForm` pour tout, `data` en JSON (`JSON.stringify(data, null, 2)`).
- Vérifications avant l'envoi (`adminRules.js`), dont `JSON.parse` ; le back revérifie tout.
- 400 sous les champs (chemin d'erreur de `data` gardé tel quel), 409 slug sous le champ, 409 version avec « Reload entry ».
- **Piège** : après un enregistrement, le formulaire doit reprendre la nouvelle `version`, sinon le suivant est un faux conflit. Testé.
- Chemin d'image suivant le slug, aperçu avec `EntryImage`.
- Suppression en deux temps, focus sur « Cancel ».
- `EntryErrorBoundary` (seul composant classe : pas de hook pour attraper les erreurs d'affichage).
- `updatedAt` dans la liste publique ; `.data-table`, `.btn-danger`, `.btn-row` dans `global.css`.

**Tests** : 231 front. Sans l'error boundary, le test échoue.

### 4d : journal et « Last updated »
- `GET /api/admin/audit` : 50 derniers événements (`findTop50ByOrderByCreatedAtDescIdDesc`, index de V11). DTO sans id de compte ni de fiche (minimisation).
- « Recent changes » : heure en UTC ; pas de lien si le dernier événement de la fiche est une suppression.
- `EntryMeta` remplace les 4 copies de « Type » et ajoute « Last updated », caché si `null`.
- Privacy Policy : journal décrit, intérêt légitime, un an.

**Tests** : 217 back, 238 front.

### 4e : cohérence et purge
**Purge après un an** (RGPD art. 5)
- `@Scheduled(cron = "${gamebase.audit.purge-cron}", zone = "UTC")`, 3 h par défaut. Une expression fausse empêche le démarrage.
- Une seule requête `DELETE … WHERE createdAt < :limit` (une méthode `deleteBy…` chargerait chaque ligne).
- `Period.ofYears(1)` et pas 365 jours (29 février). Avec 365 jours, le test échoue.
- Une ligne `INFO` à chaque passage, même à 0.

**`GET /api/admin/consistency`**
- Clés seulement : projection JPQL (`SELECT new …EntryKeyDto`) et projection MongoDB (`data` jamais lu).
- Comparaison par `Set` ; `EntryKeyDto` compare les trois champs.
- Ne corrige rien ; `admin.md` décrit les deux corrections.
- Le `WARN` donne le nombre d'orphelins, pas leurs slugs (CWE-117).
- **Découverte** : 89 fiches du jeu d'essai n'ont pas de document, et c'est normal. Les orphelins sont en rouge, les fiches sans document dans une liste repliée.

**Tests** : 228 back, 241 front. Orphelin créé à la main, puis suppression MongoDB qui échoue après le commit : détecté.

### Bilan de l'étape 4
| Choix | Pourquoi |
|---|---|
| ADMIN par script SQL | un bug de l'appli ne peut pas donner les droits |
| PostgreSQL décide, MongoDB suit | pas de transaction commune ; la seule panne possible est un orphelin invisible |
| Compensation (`TransactionHooks`) | une saga simple |
| Slug fixe, jeu et catégorie dans l'URL | clé des deux bases, pas de mass assignment |
| Éditeur JSON commun | un formulaire pour tous les jeux |
| Images existantes | pas de surface d'attaque liée aux fichiers |
| Verrou optimiste | pas de modification écrasée sans le savoir |
| Audit dans la transaction | pas de changement sans trace |
| `updated_at` sans `DEFAULT` | pas de date inventée |
| 404 pour un non-ADMIN | ne pas révéler l'admin |

**OWASP** : A01 (ADMIN par route, CSRF, mass assignment CWE-915), A03 (`$` et `.` refusés CWE-943, clé jamais recopiée CWE-917, images limitées), A04 (taille, verrou, suppression en deux temps), A05 (500 général), A08 (ordre, compensation, cohérence), A09 (journal, refus logués, CWE-117), RGPD (minimisation, purge).
**Tests** : 228 back, 241 front. Chaque protection clé retirée une fois pour voir son test échouer.

## Étape 5 : CI, Docker de production et mise en ligne
Plan dans `plan-etape-5.md`.

### 5a : bases de test séparées
**Problème** : `./mvnw test` écrivait dans ma base de développement.
- `postgres-test` (5433) et `mongo-test` (27018), profil Compose `test`, `tmpfs`.
- `application-test.properties` (dans `src/test`, absent de l'appli livrée).
- Profil `test` imposé par Maven : sans bases de test, les tests échouent au lieu d'écrire ailleurs.
- `POSTGRES_HOST` / `MONGO_HOST`, `localhost` par défaut.
- Mockito en agent Java (`-javaagent:`), `-Xshare:off` ; `<argLine>` vide pour JaCoCo plus tard.
- Ménage : `backend/AccountPage.jsx` supprimé, tag `etape-2` créé.

**Vérifié** : 228 tests au vert, base de développement inchangée (3 comptes, 111 fiches, 8 événements).

### 5b : CI et Dependabot
- Gratuit en privé : Actions (~2 000 minutes, bloqué sans moyen de paiement), Dependabot. Secret scanning et push protection payants : remplacés par une vérification de l'historique.
- `ci.yml` : `backend` (services `postgres:17` et `mongo:8`, clé JWT générée, `./mvnw verify`) et `frontend` (`npm ci`, lint, audit, tests, build).
- `permissions: contents: read`, actions officielles, `concurrency`, `timeout-minutes`, aucun secret.
- `npm audit --omit=dev --audit-level=high` : bloque seulement pour ce qui part au navigateur.
- Dependabot mensuel, groupé, majeures à part.
- README avec badge.

**Vérifié** : CI verte, rouge avec un test cassé exprès. Pas de protection de branche en privé gratuit : règle personnelle. La PR Maven 3.10.2 passait `mvnw.cmd` en CRLF → `.gitattributes`.

### 5d : Docker de production
- 4 conteneurs, seul Caddy publie des ports.
- Back : build JDK, image finale JRE Alpine avec le seul `.jar`, utilisateur `app` (`uid=100`), `MaxRAMPercentage=75`.
- Front : build Node, image Caddy.
- **Caddyfile** : HTTPS automatique, `www` redirigé ; en-têtes avec `defer` (un seul exemplaire) ; HSTS réglable (300 s puis un an) ; CSP stricte, possible car aucun script inline ni CDN ; cache d'un an pour `assets/` ; 512 Ko au plus sur `/api` (413) ; Actuator non transmis.
- **Compose** : projet `gamebase-prod`, aucun port pour les bases (Docker passe avant `ufw`), healthchecks et `depends_on`, `${NOM:?}` (pas de démarrage avec une variable vide), journald sur le serveur, sous-réseau fixé.
- **Moindre privilège** (`deploy/initdb/`) : PostgreSQL propriétaire de la seule base gamebase, MongoDB `readWrite` sur gamebase (`MONGO_AUTH_DB`).
- **Vraie IP** : `forward-headers-strategy=native`, `internal-proxies` = sous-réseau Docker. `framework` écarté.
- **Actuator** : `health` seul, `{"status":"UP"}`.

**Tests** : 235 back. Vrai Tomcat pour le proxy de confiance (MockMvc ne passe pas par Tomcat). MockMvc n'écrit pas `SameSite` du cookie CSRF : testé sur le vrai serveur.
Job CI `docker`. Un healthcheck en échec ne redémarre pas le conteneur.
**Vérifié** sur `https://localhost` : tout `healthy`, cookies, CSP, 308, 413, `uid=100`, vraie IP dans les logs. MongoDB ne refuse pas `listDatabases`, il ne montre que gamebase : c'est ça, la preuve.

### 5e : données de départ et sauvegardes
- **Profil `seed`** : `DevDataSeeder` en `@Profile({"dev", "seed"})`, sans serveur web, arrêt après le chargement (dans `main`, que les tests n'appellent pas). Écartés : copier mes bases locales, une migration avec des `INSERT`.
- **Trouvé par le test** : sans serveur web, la chaîne de filtres ne pouvait pas être créée. Le démarrage aurait échoué le jour de la mise en ligne. → `@ConditionalOnWebApplication`.
- `@ActiveProfiles` **remplace** le profil `test` : les tests déclarent `{"test", "seed"}`.
- `backup.sh` : dumps dans les conteneurs, fichier `.part` renommé à la fin, `umask 077`, 14 jours, `set -euo pipefail`, pas de `:` dans les noms.
- `restore.sh` : confirmation `RESTAURER`, Caddy et back arrêtés, PostgreSQL en une transaction, `--wait`.
- Copie sur PC : BitLocker, dossier du profil, jamais de cloud, 14 jours.
- Privacy Policy : sauvegardes 14 jours, logs 6 mois ; « supprimées immédiatement de la base du site ».

**Vérifié** : seed deux fois sans doublon, sauvegarde, volumes supprimés, restauration, mêmes nombres, 0 orphelin. 237 tests back.

### 5f : mise en ligne reportée

#### Besoin et critères
4 conteneurs, images construites au déploiement : il faut un VPS.
| Critère | Valeur | Pourquoi |
|---|---|---|
| Mémoire | 4 Go | back 1 Go, MongoDB 0,5 Go, PostgreSQL, Caddy, builds |
| CPU, disque | 2 vCPU, 40 Go | builds, images, bases, sauvegardes, logs |
| Localisation | UE, société européenne | RGPD, pas de CLOUD Act |
| Système | Debian 13 | stable, supporté par Docker |
| Réseau | IPv4 incluse | GitHub n'est pas joignable en IPv6 |
| Exploitation | console de secours, clé SSH, sans engagement | |

Choix : **OVHcloud VPS-1** (2 vCores, 4 Go, 40 Go NVMe), France ; domaine déjà chez OVHcloud.

#### Pénurie de mémoire vive de 2026
La demande des centres de données a fait exploser le prix de la DRAM.
- **OVHcloud** : nouveaux prix au 1er avril 2026 ([OVHcloud](https://us.ovhcloud.com/resources/blog/pricing-evolution-of-public-cloud-bare-metal-and-vps-at-ovhcloud/)), nouvelle gamme VPS ([blog OVHcloud](https://blog.ovhcloud.com/?p=32343)), hausses jusqu'à 87 % annoncées en août ([The Register](https://theregister.com/off-prem/2026/08/11/ovh-cloud-warns-of-87-price-hikes-to-help-it-cover-rampocalypse-costs/5285867), [Techzine](https://www.techzine.eu/news/infrastructure/143525/ovhcloud-warns-price-hikes-of-up-to-87-due-to-memory-shortage/), [InfoQ](https://infoq.com/news/2026/08/ovhcloud-memory-price-rise)), VPS indisponibles ([forum OVHcloud](https://community.ovhcloud.com/t/configurateur-vps-vps-temporairement-indisponibles/53492)).
- **Hetzner** : +25 à 37 % en avril ([Hetzner](https://www.hetzner.com/pressroom/statement-price-adjustment), [Tom's Hardware](https://www.tomshardware.com/tech-industry/hetzner-to-raise-prices-by-up-to-37-percent-from-april-1)), ~+99 % en juin ([heise](https://heise.de/-11333037)), CX23 indisponible ([Vincent Schmalbach](https://www.vincentschmalbach.com/hetzner-cheap-cloud-unavailable-price-increases/)).
- **Scaleway** : DEV1-M de 0,0198 € à 0,0202 €/h en juin ([Scaleway](https://www.scaleway.com/en/blog/a-transparent-update-on-scaleway-pricing/)).
- Pas de retour à la normale avant 2027-2028 ([The Register](https://www.theregister.com/2026/01/14/dram_infrastructure_costs/), [webhosting.today](https://webhosting.today/2026/05/12/the-cheap-vps-era-is-over-ai-hardware-demand-repriced-the-market/)).

**Constaté le 30/11/2026** : VPS-1 et VPS-2 sans localisation en Europe ; seule offre : Singapour à 45,72 € HT/mois sur 12 mois (≈ dix fois le prix, hors UE). Preuve : `docs/preuves/vps-non-disponible.png`.

#### Comparatif
| | OVHcloud VPS-1 | Hetzner CX23 / CPX22 | Scaleway DEV1-M |
|---|---|---|---|
| Pays | France | Allemagne | France |
| Ressources | 2 vCores, 4 Go, 40 Go | 2 vCPU, 4 Go, 40 / 80 Go | 3 vCPU, 4 Go, disque en plus |
| Prix/mois | dès **3,81 € HT** ([OVHcloud](https://www.ovhcloud.com/fr/vps/vps-2gb/)) | CPX22 **19,99 €** | ~**14,74 €** hors disque et IPv4 ([Scaleway](https://www.scaleway.com/en/pricing/virtual-instances-pricing/)) |
| Disponibilité | **aucune en Europe** | CX23 indisponible | disponible |
| Pour | le moins cher, domaine déjà là | fiable | Paris, à l'heure |
| Contre | pas de stock | hors France, ~5× le prix | ~4× le prix |

Prix à revérifier le jour de la commande.

#### Décision
Examen le **14 décembre 2026** : pas de mise en ligne avant, sauf retour du VPS-1. Payer 3 à 4 fois plus pour quelques jours n'est pas justifié, tout est testé sur la pile locale. Plan B : Scaleway DEV1-M (annexe de `deploiement.md`).

#### Ce qui est prêt
| Élément | État |
|---|---|
| CI, Dependabot | en service |
| Images, Caddy, HTTPS, en-têtes, moindre privilège | testé en local |
| `seed`, sauvegarde, restauration | testé en local |
| `deploy.sh` | cas d'erreur testés dans Debian 13 |
| `deploiement.md` | écrit, pas encore exécuté |
| Clé SSH, `contact@gamebase.me` | prêtes |
| `legalInfo.js` | à remplir avec l'hébergeur |

#### `deploy/deploy.sh`
- Toujours un tag (`v1.0.0`) : on sait ce qui tourne et on peut revenir en arrière.
- Refuse : pas de tag ou tag inconnu, root, `.env.prod` absent ou pas en `600`, fichiers modifiés sur le serveur.
- Sauvegarde, build avec les images de base à jour, `up --wait`, journal `~/deploy.log`, commande de retour arrière en cas d'échec.
- Tout dans `main()` : bash lit tout avant d'exécuter, le `checkout` ne modifie pas le script en cours.
- Testé dans Debian 13 (5 refus, un échec volontaire). Deux défauts corrigés : `trap ERR` affichait trois fois (→ `trap EXIT`), et le trap lisait des variables `local` disparues (→ globales).

#### Gel du code (30/11/2026)
Dossier le 11 décembre, examen le 14 : corrections indispensables seulement, tag `v1.0.0`.
- `docs/plan-de-tests.md` : 237 tests back (118 unitaires, 46 d'intégration, 73 de bout en bout et sécurité), 242 front, recette manuelle.
- `docs/dossier/sources.md` : la matière de chaque partie du dossier.

#### Démonstration pour l'examen
La pile de production tourne sur mon PC (seuls l'adresse et le certificat changent) :
```bash
alias dcp='docker compose -f docker-compose.prod.yml --env-file .env.prod'
dcp up -d --build --wait
dcp run --rm -e SPRING_PROFILES_ACTIVE=prod,seed backend
```
Puis `https://localhost` : en-têtes (`curl -skI https://localhost/`), `dcp ps` (seul Caddy publie), moindre privilège, sauvegarde et restauration, CI et Dependabot sur GitHub.

## Accessibilité
Références : **WCAG 2.2** et **RGAA 4.1**.

### Focus visible
- Aucun style ne retire le contour de focus des liens et boutons.
- Champ de recherche sans contour (maquette) : le cadre s'éclaircit avec `:focus-within`. D'abord `#3A3C46` (1,8:1, insuffisant), puis `#8C8C96` (5,8:1 ; 3:1 demandé, WCAG 1.4.11).
- Règle : **on peut changer l'apparence du focus, jamais le supprimer** (WCAG 2.4.7, RGAA 10.7).
- `AnchorSlider` : `<input type="range">` invisible sur le dessin, anneau clair au focus clavier (`:focus-visible`, ~15:1), « R3 » annoncé (`aria-valuetext`).

Contraste : `(L1 + 0,05) / (L2 + 0,05)`, de 1:1 à 21:1.

### Onglets au clavier
- Rôles `tablist`, `tab`, `tabpanel`, `aria-selected`, `aria-controls`, `aria-labelledby`.
- *Roving tabindex* : un seul arrêt de Tab, les flèches changent d'onglet (WCAG 2.1.1, 4.1.2 ; RGAA 7.1, 7.3).

### Autres mesures
| Mesure | Critère |
|---|---|
| Lien actif en `aria-current="page"` | WCAG 1.3.1 |
| Libellé masqué du champ de recherche | WCAG 3.3.2 / 4.1.2, RGAA 11.1 |
| Filtre choisi en `aria-pressed` | WCAG 4.1.2, RGAA 7.1 |
| Filtres à icône nommés par `aria-label`, image en `alt=""` | WCAG 1.1.1 / 4.1.2, RGAA 1.2 / 11.9 |
| Nombre de résultats en `aria-live="polite"` | WCAG 4.1.3, RGAA 7.5 |
| Titres `h2`/`h3` dans l'ordre, stats en `<dl>`, listes en `<ul>` | WCAG 1.3.1, RGAA 9.1 / 9.3 |
| Carré « ATK » en `aria-hidden`, type écrit à côté | WCAG 1.3.1 |
| Espace dans « All games 02 » | WCAG 2.5.3 / 4.1.2, RGAA 6.1 |
| Jeu à venir : pas un lien | WCAG 2.4.4, RGAA 6.1 |
| Artwork avec texte alternatif, image d'en-tête en `alt=""` | WCAG 1.1.1, RGAA 1.2 / 1.3 |
| Tier list : un `h2` « SSS tier » par tier, cartes en `<ul>`, `<time dateTime>` | WCAG 1.3.1 / 2.4.6, RGAA 9.1 |
| Login : vrais `<label for>`, `placeholder` jamais à la place du libellé | WCAG 1.3.1 / 3.3.2, RGAA 11.1 / 11.2 |
| Login : `autocomplete` sur chaque champ | WCAG 1.3.5, RGAA 11.13 |
| Login : focus en bordure orange (~6,8:1) | WCAG 2.4.7 / 1.4.11, RGAA 10.7 |
| Discord en `disabled` | WCAG 4.1.2, RGAA 7.1 |
| Erreurs en texte, pas seulement en couleur ; `aria-invalid` | WCAG 1.4.1, 3.3.1 |
