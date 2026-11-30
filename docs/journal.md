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

### Bilan de l'étape 1

**Ce qui est livré**
| Élément | Détail |
|---|---|
| Environnement | PostgreSQL 17 et MongoDB 8 dans Docker, secrets dans `.env`, Maven Wrapper |
| Back | Spring Boot 4.2 / Java 21, couches controller → service → repository |
| Base relationnelle | 7 tables, 2 migrations Flyway (V1, V2), 27 contraintes nommées, 3 index sur clés étrangères |
| Base NoSQL | collection `entry_details` avec un index unique (game, category, slug) |
| API | 4 routes de lecture, réponses en DTO, erreurs 404/400 au format ProblemDetail |
| Jeu d'essai | Silver Palace : 5 catégories, 110 fiches, détails MongoDB, chargé en profil dev et relançable |
| Tests | 39 tests : unitaires (services avec Mockito), controllers (MockMvc), repositories et jeu d'essai sur les vraies bases |
| Documentation | `journal.md`, `securite.md` (7 mesures référencées OWASP), `jeu-essai.md` (tests des contraintes et du jeu d'essai) |

**Les décisions importantes**
- **Passage à Spring Boot 4.2** dès le squelette, parce que la branche 3.5 ne reçoit plus de correctifs gratuits. La migration ne coûtait presque rien à ce moment-là.
- **Un slug n'est unique que dans sa catégorie** : la catégorie fait donc partie de l'URL de l'API et des documents MongoDB. Ce problème a été repéré en relisant le modèle, **avant** d'écrire le SQL, ce qui a évité de devoir corriger une migration.
- **Les contraintes sont dans la base, pas seulement dans le code** (CHECK, UNIQUE, clés étrangères) : même une erreur du back ne peut pas enregistrer de données incohérentes.
- **Contenu libre MongoDB dans un champ `data`** : Spring Data doit connaître les champs de la racine, mais accepte n'importe quelle forme dans une Map.
- **Une migration commitée ne se modifie plus** : d'où la V2 plutôt qu'une modification de V1.
- **Jeu d'essai en Java depuis un seul fichier JSON**, pour que PostgreSQL et MongoDB ne puissent pas se contredire.

**Les difficultés rencontrées et ce que j'en retiens**
- **Les changements de Spring Boot 4** (starters découpés, propriétés MongoDB renommées) : j'ai vérifié les noms directement dans les jars plutôt que de me fier à des exemples trouvés en ligne, qui sont souvent écrits pour la version 3.
- **Des contraintes PostgreSQL sans nom** donnaient des erreurs peu lisibles (`users_check`) : d'où la convention `pk_`, `fk_`, `uq_`, `chk_`, `idx_`.
- **Les index sur les clés étrangères** ne sont pas automatiques dans PostgreSQL : j'en ai oublié un au début (`tier_lists.game_id`), repéré en relisant `\d tier_lists`. La règle est maintenant écrite dans les conventions du projet.
- **Une vérification mal faite peut faire croire à un bug** : en arrêtant l'application juste après « Started », j'ai interrompu le jeu d'essai, qui s'exécute un peu après. Ça a quand même confirmé que le rollback PostgreSQL fonctionne.
- **Les accents mal affichés** dans la console Windows et dans `Invoke-WebRequest` : j'ai vérifié les octets en base pour être sûr que la donnée elle-même était correcte avant de chercher à corriger quoi que ce soit.

**Limites connues, à traiter plus tard**
- Les tests utilisent les bases Docker de développement. À l'étape 5, la CI aura ses propres bases.
- Spring Security n'est pas encore en place. Il arrive à l'étape 3 avec les comptes, avec les tests d'accès refusé.
- L'avertissement Mockito (« self-attaching ») sera corrigé avec la configuration de la CI.
- Les noms de certains fichiers d'images ne correspondent pas encore aux slugs. Ils seront corrigés au début de l'étape 2.

## Étape 2 : front React (terminée)

### Images des personnages
Un personnage a trois images : une **icône**, une **card** (portrait recadré pour les listes) et une **full** (illustration complète pour la fiche). `entries.image` contient l'icône (`<slug>.webp`), qui respecte la convention commune à toutes les fiches. Les variantes card et full sont propres aux personnages : elles vont donc dans le document MongoDB (`data.images.card`, `data.images.full`), avec les fichiers `<slug>_card.webp` et `<slug>_full.webp`. Le tiret bas ne peut jamais apparaître dans un slug, il sépare donc le slug du nom de la variante sans ambiguïté.

### Création du projet front
- Projet **React + Vite en JavaScript** (`frontend/`), créé avec le modèle officiel de Vite, dont j'ai retiré les fichiers de démonstration.
- **ESLint** gardé comme outil de qualité de code : la dernière version du modèle Vite installait oxlint à la place, je l'ai remplacé par ESLint avec la configuration recommandée pour React (`npm run lint`).
- **React Router 8** pour les routes, **Vitest + React Testing Library + jsdom** pour les tests (`npm test`). Aucune autre librairie : CSS simple et `fetch`, intégré au navigateur, pour appeler l'API.
- **Proxy Vite** : en développement, les appels `/api/...` du front sont transmis au back (port 8080). Le navigateur ne voit qu'un seul serveur, donc pas besoin de CORS en développement. Le CORS limité à l'URL du front viendra avec Spring Security et la mise en production.

### Déplacement et renommage des images
- Les 166 images de `images/` sont passées dans `frontend/public/images/`, avec **`git mv`** : Git voit 164 renommages, donc l'historique de chaque fichier est conservé. Les 2 images « -alt » inutiles ont été supprimées.
- Les noms suivent maintenant les slugs : tirets au lieu des tirets bas (`silver-palace`), armes sans « the-…-mystery » (`bloodbath.webp`), icônes des personnages au nom du slug, et 4 noms d'epiphanies corrigés (fautes de frappe, apostrophe).
- **Les dossiers des personnages et des armes sont mis à plat** : les sous-dossiers par rareté (`5-stars/`) et par variante (`cards/`) ont disparu. Le chemin d'une image se calcule à partir du slug seul, et si la rareté d'une fiche change, aucun fichier n'est à déplacer.
- **Méthode** : un script calcule d'abord tous les déplacements sans rien modifier, puis je les compare aux 138 chemins attendus par le jeu d'essai. Ce plan à blanc a révélé que les images étaient rangées dans des sous-dossiers que je n'avais pas vus. Rien n'avait encore été déplacé, j'ai corrigé le script avant de l'appliquer.
- **Un test Vitest** (`src/images.test.js`) vérifie en continu que chaque image attendue par le jeu d'essai existe, qu'aucune image de fiche n'est inutilisée et que les noms respectent la convention. Je l'ai vérifié en cachant volontairement une image : le test échoue et donne son nom.

### Page 1 : page d'un jeu et mise en page commune
**Back : migration V3 et « Latest character »**
- `V3__add_entry_release_date.sql` ajoute `entries.release_date` (`DATE`, facultative). Encore une nouvelle migration plutôt qu'une modification des précédentes.
- `GET /api/games/{game}` renvoie maintenant `latestCharacter` : le personnage dont la date de sortie est la plus récente, avec son détail MongoDB (image full, élément, rôle), ou `null` si aucun n'a de date. La page jeu a ainsi tout ce qu'il lui faut en un seul appel.
- Dans le jeu d'essai, Cinderella a la date `2026-11-01`. C'est une valeur d'essai : la maquette n'en donne pas.

**Front : comment les données arrivent**
- **Proxy Vite** : le navigateur appelle `/api/...` sur le serveur de Vite (port 5173), qui transmet à Spring Boot (port 8080). Une seule origine pour le navigateur, donc pas de CORS en développement.
- **`api/client.js`** est le seul endroit qui appelle `fetch`. Il transforme une réponse d'erreur (ProblemDetail) en `ApiError` avec le code HTTP, pour que les pages n'aient pas à lire les réponses HTTP elles-mêmes.
- **`api/useGame.js`** charge le jeu quand le slug de l'URL change, et annule la requête (`AbortController`) si on change de page avant la réponse.
- **`GameLayout`** charge le jeu une seule fois et le donne à la page affichée (`<Outlet context={game} />`). Toutes les pages d'un jeu partagent donc la même sidebar sans recharger les données.

**Composants communs**, chacun repris d'un élément répété de la maquette : `AppShell` (structure), `Sidebar` (avec le menu mobile), `BurgerButton`, `HeaderIcons`, `GameNav`, `TopBar`, `Footer`, `CommunityStrip`, `SectionHeading`, `CategoryTile`, `RarityBadge`, `LatestCharacter`. Les couleurs et tailles de la maquette sont écrites une seule fois en variables CSS (`styles/tokens.css`) ; les règles communes (boutons, survols, cartes, badges) sont dans `styles/global.css`.

**Choix techniques**
- L'ordre des rubriques (sidebar et tuiles) est calculé à un seul endroit (`gameLinks.js`) : les catégories de l'API, la tier list juste après les personnages, Guides à la fin. On retrouve l'ordre de la maquette sans le coder en dur.
- Le lien actif utilise `NavLink`, qui ajoute `aria-current="page"` : la même information sert au CSS (lien orange) et aux lecteurs d'écran.
- Le menu mobile se referme dès qu'on clique un lien, sinon il resterait ouvert par-dessus la nouvelle page.
- Les valeurs MongoDB sont des slugs (`striker-dps`), utiles pour les filtres et les noms d'icônes ; le texte affiché (« Striker DPS ») est dans `labels.js`.

**Tests** : 23 tests front (client API, ordre des rubriques, sidebar et burger, lien actif, page jeu avec réponse normale, sans personnage daté, 404 et erreur serveur), et 47 tests back. Vérifié aussi de bout en bout : front et back lancés ensemble, appel de l'API à travers le proxy.

**Largeur du contenu : écart volontaire avec la maquette.** La maquette limite la zone de contenu à 1240px centrés (`max-width: 1240px; margin: 0 auto`, sur 12 pages sur 13). Comme elle est dessinée pour un écran de 1440px, où la zone à droite de la sidebar ne fait qu'environ 1207px, cette limite n'y est jamais visible. Sur un écran de 1920px, elle laissait en revanche environ 220px vides de chaque côté. Décision : le contenu occupe toute la largeur disponible, avec seulement le padding de la maquette. Les limites sur les blocs de texte sont gardées, pour que les lignes restent lisibles.

### Page 2 : liste des armes
**Back : migration V4 et tri**
- `V4__add_category_texts_and_entry_short_name.sql` ajoute `categories.intro` (la phrase sous le titre de la page de liste), `categories.item_name` (le nom d'une fiche au singulier, pour « Search a weapon… » et « No weapon found ») et `entries.short_name` (le nom court des cartes, « Bloodbath » pour « The Bloodbath Mystery »). Ces textes sont du contenu propre à chaque jeu : ils vivent avec les données plutôt que dans le code du front, et l'admin pourra les modifier.
- Les listes sont triées par **rareté décroissante puis par nom**, comme la maquette. Avec `DESC`, PostgreSQL met les valeurs `NULL` en premier : le réglage `hibernate.order_by.default_null_ordering=last` les envoie à la fin. Un test vérifie qu'une fiche sans rareté passe après les 3★, même si son nom commence par « A ».

**Front : une seule page pour toutes les listes**
- `CategoryPage` sert pour toutes les catégories : la route `/:game/:category` lit la catégorie dans le jeu déjà chargé par `GameLayout`. Une catégorie inconnue affiche directement la page 404, sans appeler l'API.
- **Filtrage dans le navigateur** : une catégorie contient au plus quelques dizaines de fiches. Les filtrer en JavaScript est instantané, sans appel à l'API à chaque lettre tapée.
- **Filtre de rareté calculé à partir des données** : les raretés présentes dans la liste, de la plus haute à la plus basse. Il n'apparaît qu'avec au moins deux raretés différentes, ce qui correspond exactement aux maquettes (armes et personnages oui ; artefacts, epiphanies et catalysts non).
- **Hook générique `useApiData(path)`** : la logique de chargement et d'annulation, écrite une seule fois, sert maintenant à toutes les pages (il remplace `useGame`).
- **Nouveaux composants** : `PageHero` (en-tête des listes), `SearchBox`, `FilterGroup`, `EntryCard` et `EntryImage`.
- **Image par défaut** : le logo Gamebase estompé, affiché quand une fiche n'a pas d'image ou quand le fichier est introuvable (événement `onError` du navigateur).
- **Accessibilité** : le libellé du champ de recherche est lu par les lecteurs d'écran (texte masqué), les filtres indiquent le bouton choisi avec `aria-pressed`, et le compteur est annoncé quand il change (`aria-live`). Le champ de recherche n'a pas de contour, comme la maquette, mais son cadre s'éclaircit quand il a le focus, pour que la navigation au clavier reste visible.

**Tests** : 36 tests front (dont 8 sur la page de liste : affichage, filtre, recherche, remise à zéro, liste vide, catégorie sans rareté, catégorie inconnue sans appel à l'API ; et 4 sur la carte, dont l'image par défaut) et 48 tests back. Vérifié aussi de bout en bout à travers le proxy.

### Page 3 : fiche d'une arme
Le plan de l'étape 2 est maintenant écrit dans `plan-etape-2.md`. La fiche arme, prévue en page 5, passe en page 3, parce qu'elle prolonge directement la liste des armes.

**Back : migration V5**
- `V5__add_game_notice.sql` ajoute `games.notice`, l'avertissement affiché en haut des fiches (« Data based on the closed beta test (CBT2)… »). Ce texte dépend du jeu et de ses phases de test, pas de la fiche : il va donc dans la table du jeu, il est rempli par le jeu d'essai, et l'admin pourra le modifier. Il n'est pas écrit en dur dans le front.
- `GET /api/games/{game}` le renvoie dans le champ `notice`. Sans texte, le front cache l'encadré.

**Front : une seule page pour toutes les fiches**
- La route `/:game/:category/:slug` affiche `EntryPage`. Elle charge la fiche, puis la confie au modèle de sa catégorie (`WeaponDetail` pour les armes). Une catégorie inconnue, ou dont le modèle n'existe pas encore, affiche la 404 sans appeler l'API. Une fiche inconnue (réponse 404 de l'API) l'affiche aussi.
- **Nouveaux composants**, prévus dans le plan : `EntryHero` (en-tête des 4 types de fiches), `TagBadge`, `Note`, `StatGrid`, `AnchorSlider`, plus `DetailSection` (titre de section des fiches).
- **Chaque section n'apparaît que si ses données existent.** Seule Bloodbath a un détail complet dans le jeu d'essai : les autres armes affichent leur en-tête, sans bloc vide.
- **Choix validés :** l'effet est affiché en texte simple (les chiffres ne sont pas colorés comme dans la maquette), « Last updated » est caché (aucune date en base), et le lore n'est affiché que s'il existe.
- Les stats utilisent une liste de définitions (`<dl>`, `<dt>`, `<dd>`) : un lecteur d'écran annonce chaque couple nom / valeur.

**Tests** : 8 tests sur la fiche (en-tête, avertissement, stats, slider, lore présent ou absent, arme sans détail, fiche inconnue, catégorie pas encore codée), soit 44 tests front, et 49 tests back.

**« Related weapons » et attributs des listes**
- `GET /api/games/{game}/{category}` renvoie maintenant, pour chaque fiche, un champ `attributes` rempli depuis MongoDB (`{ "identity": "saviour" }` pour une arme).
- **Une seule requête MongoDB pour toute la catégorie** (`findByGameAndCategory`), au lieu d'une par fiche : 38 armes = 1 requête au lieu de 38 (le problème dit « N+1 »). Les détails sont rangés par slug dans une `Map`, pour retrouver celui de chaque fiche directement. Un test Mockito vérifie qu'aucune autre requête MongoDB n'est faite.
- **Règle de remplissage** : `attributes` contient les valeurs simples (texte, nombre, booléen) du premier niveau de `data`. On obtient `identity` pour les armes, `element` et `role` pour les personnages, sans liste de champs à écrire pour chaque catégorie ni pour chaque jeu. Les listes et objets (stats, effet, compétences) restent réservés à la fiche complète, ce qui garde la réponse de liste légère. Une fiche sans document MongoDB a des attributs vides (`{}`), jamais `null`.
- **Jeu d'essai** : l'identité « Saviour » est ajoutée aux 5 armes que la maquette montre dans « Related weapons » (Fine Stitches, Ivory Tower, Would-Be Adults, Blade-Wind, Bullet). Les autres armes n'ont pas d'identité, car je n'invente pas de données de jeu.
- **Front** : la section charge la liste des armes, garde celles de la même identité sans l'arme affichée, et les groupe par rareté (`RelatedEntries`). L'ordre de l'API (rareté puis nom) est conservé. La section est cachée si aucune autre arme ne correspond, pendant le chargement ou en cas d'erreur, parce que c'est un bloc secondaire.
- Les cartes réutilisent `EntryCard` avec une option `compact` (pas de badge sur l'image, nom plus petit), plutôt qu'un deuxième composant de carte.
- **Retour en haut de page (`ScrollToTop`)** : React Router change le contenu sans toucher au défilement. En cliquant une arme liée, en bas de la fiche, la nouvelle fiche s'ouvrait donc elle aussi en bas. Le composant remonte en haut à chaque changement de chemin. Ça corrige aussi le passage de la liste à une fiche.

**Tests** : 51 tests back (dont la requête unique et le filtrage des attributs) et 48 tests front (Related affiché, groupé et sans l'arme elle-même, Related caché, carte compacte, retour en haut).

### Page 4 : listes des artefacts, epiphanies et catalysts
Les trois maquettes reprennent la page des armes (en-tête, recherche, compteur, message vide), mais **pas la même carte** :
| Catégorie | Carte | Grille |
|---|---|---|
| Weapons | verticale, image recadrée | colonnes de 160px min. |
| Epiphanies | verticale, image entière sur fond uni | 170px min. |
| Artefacts, Catalysts | horizontale : image à gauche, nom et courte description à droite | 340px min., une colonne sur mobile |

**Choix principal : les réglages d'affichage sont des données, pas du code.** La première idée était un objet dans le front qui associait chaque slug de catégorie à une forme de carte. Mais alors, ajouter un jeu aurait demandé de modifier le code. La règle retenue : **un nouveau jeu = des données, pas du code.**
- **Migration V6** : deux colonnes dans `categories`.
  - `card_style` : `'card'`, `'contain'` ou `'tile'`, NOT NULL DEFAULT `'card'`. Une contrainte `chk_categories_card_style` refuse toute autre valeur, et un test JPA le vérifie.
  - `has_details` : booléen, NOT NULL DEFAULT TRUE. Il vaut `false` pour les catalysts : leur maquette n'a pas de fiche détaillée, donc leurs cartes ne sont pas des liens. On ne propose pas un clic qui mènerait à une 404.
  - Avec les valeurs par défaut, les catégories déjà en base restent valides sans rien remplir.
- Les deux valeurs sont dans `CategoryDto`. Le jeu d'essai les remplit et reprend la valeur par défaut quand un champ est absent du JSON (`Boolean` plutôt que `boolean` côté Java, pour savoir si le champ était présent).
- **Front** : `CategoryPage` lit `category.cardStyle` et `category.hasDetails`. Aucun nom de catégorie n'est écrit dans le code.

**Description des cartes horizontales (`summary`)**
- Dans la maquette, cette ligne contient un texte de remplacement (« [Short effect description] », « [Where to find] »). J'ai choisi un champ facultatif `data.summary` dans MongoDB : sans texte, la ligne n'est pas affichée.
- **Multilingue** : les textes MongoDB existants (`effect`, `setEffect`, `description`, `lore`) sont déjà écrits `{ "en": "…" }`, donc `summary` suit la même forme. `attributes` ne prenait que les valeurs simples. Il prend maintenant aussi les **textes traduits**, c'est-à-dire les objets qui contiennent une clé `"en"` de type texte. L'objet `images` des personnages (`{ card, full }`) n'en a pas : il reste exclu.
- Conséquence acceptée : les textes traduits du premier niveau (`setEffect` d'un artefact, `effect` d'une epiphany) arrivent eux aussi dans les listes. C'est quelques centaines de caractères par fiche, au lieu d'une liste de champs à écrire pour chaque catégorie.
- Jeu d'essai : seul City Grime Alliance a un `summary`, tiré de son effet de set. Je n'invente pas les sources des catalysts.

**Composants**
- `EntryTile` : nouvelle carte horizontale. Elle est séparée d'`EntryCard`, parce que sa structure est trop différente. Sans `to`, c'est un `<div>` : pas de lien, pas de survol, pas de zoom sur l'image.
- `EntryCard` : nouvelle option `contain` (image entière). Elle accepte aussi l'absence de lien, pour une catégorie « card » sans fiche détaillée.

**Écarts avec la maquette**
- Les cartes d'epiphany affichent le badge et la barre de rareté (5★), alors que la maquette n'en a pas : c'est mon choix, pour rester cohérent avec les armes. Le filtre de rareté, lui, est caché tout seul, car toutes les epiphanies ont la même rareté.
- Image des catalysts en 76px, comme les artefacts, au lieu de 72px : cette différence de 4px aurait demandé un troisième réglage en base pour un effet presque invisible.

**Tests** : 54 tests back (contrainte CHECK, réglages du jeu d'essai et valeurs par défaut, textes traduits dans `attributes`, DTO) et 57 tests front (cartes horizontales avec et sans description, catalysts sans lien, epiphanies en image entière sans filtre, armes inchangées, `EntryTile`, `EntryCard` sans lien).

### Page 5 : liste des personnages
La maquette ajoute deux filtres à icônes (Element, Role) et une carte au format portrait.

**Back : migration V7**
- **Carte `portrait`** : nouvelle valeur de `card_style`. Une contrainte CHECK ne se modifie pas : V7 la supprime puis la recrée avec `'portrait'`. V6, déjà appliquée, n'est jamais retouchée.
- **Table `category_filters`** (`category_id`, `attribute`, `label`, `icon_folder`, `position`) : « les fiches de cette catégorie se filtrent par ce champ de leur détail MongoDB ». Pour les personnages : `element` et `role`.
  - **Pourquoi une table** : pour que le front n'écrive ni « characters », ni « element » (règle « des données, pas du code »).
  - **Pourquoi pas une colonne `'element,role'`** : une liste dans une seule case ne respecte pas la première forme normale.
  - Contraintes nommées : `fk_category_filters_category`, en `ON DELETE CASCADE` parce qu'un filtre n'a pas de sens sans sa catégorie, et `uq_category_filters_category_attribute`. Pas d'index en plus : `category_id` est déjà en tête de l'UNIQUE.
  - Les boutons ne sont pas en base : ce sont les valeurs présentes dans la liste. L'icône suit la convention `/images/<jeu>/<icon_folder>/<valeur>.webp`.
- **Une seule requête pour les filtres de tout le jeu** (`findByCategoryGameIdOrderByPositionAscIdAsc`), regroupés par catégorie avec `Collectors.groupingBy`, comme pour les attributs (pas de requête par catégorie). `CategoryDto` reçoit `filters`, une liste vide quand il n'y en a pas, jamais `null`.
- La relation reste à sens unique (`CategoryFilter` → `Category`), comme `Category` → `Game` : aucune liste n'est chargée automatiquement.
- **Jeu d'essai** : les filtres sont mis à jour par leur attribut. Un filtre retiré du JSON est **supprimé**, contrairement aux fiches : rien ne pointe vers un filtre, et un filtre oublié resterait affiché.

**Back : règle des objets plats**
`attributes` garde maintenant les valeurs simples et les **objets plats**, c'est-à-dire les objets dont toutes les valeurs sont simples. Cette règle unique remplace « valeur simple ou texte traduit ». Elle couvre `summary { en }` et `images { card, full }`, l'image portrait des cartes. Un objet qui contient un autre objet ou une liste (`effect` d'une arme, `stats`, compétences) reste réservé à la fiche complète.

**Jeu d'essai** : élément, rôle et identité des 13 personnages, fournis par moi et vérifiés : les slugs et les raretés sont les mêmes que dans le jeu d'essai. Un test vérifie que chaque personnage a ces trois champs.

**Tests** : 59 tests back. Les nouveaux portent sur `portrait` accepté, les filtres d'un jeu triés sans ceux d'un autre jeu, l'attribut en double refusé, les filtres du jeu d'essai (ordre, mise à jour, suppression), la requête unique, les objets plats et le JSON de l'API.

**Front**
- **`CategoryPage` lit `category.filters`** : un `FilterGroup` par filtre, après celui de la rareté. La page ne contient ni « characters », ni « element ». Les boutons sont les valeurs présentes dans les fiches (`attributes`) : un nouvel élément apparaît dès qu'une fiche l'utilise. Comme pour la rareté, un groupe qui n'a qu'une valeur est caché.
- **État des filtres** : un seul objet `{ element: 'ignis', role: null }`, rangé par nom d'attribut, plutôt qu'un `useState` par filtre, car le nombre de filtres vient des données. Tous les filtres se combinent (`every`), et « Reset filters » vide l'objet.
- **Pas de bouton « All »** sur ces filtres, comme dans la maquette : un deuxième clic sur le bouton sélectionné le désélectionne.
- **`FilterGroup`** accepte une option avec icône : le bouton n'affiche que l'image, avec `aria-label` pour les lecteurs d'écran et `title` au survol. Le bouton sélectionné a un fond `#23252E` (`--color-filter-selected`) et une bordure orange, au lieu du fond clair des boutons texte, qui cacherait les icônes, claires elles aussi.
- **Libellés** : `labels.js` gagne `ATTRIBUTE_LABELS` (nom de l'attribut → libellés). Son ordre sert aussi à l'ordre des boutons (celui de la maquette), puis les valeurs inconnues viennent par ordre alphabétique avec leur slug comme texte. Ce fichier reste provisoire (voir le plan, « À réfléchir avant le passage en français »).
- **Carte `portrait`** (`EntryCard`) : image au format 256 × 364 des fichiers `_card`, nom en 15px sur une ligne coupée par « … » (`min-width: 0` permet au texte de rétrécir dans un flex), grille de 138px. L'image affichée est `attributes.images.card`, sinon l'image de la fiche.
- **Écarts avec la maquette** :
  - la maquette affiche les 7 éléments, même Ferrugo, qu'aucun personnage n'a ; ici seuls les éléments utilisés sont affichés, puisque les boutons viennent des données ;
  - les icônes de rôle font 24px au lieu de 20px, pour ne pas ajouter un réglage en base juste pour cette taille.
- **Tests** : 67 tests front. Les nouveaux portent sur l'ordre des groupes et des boutons, l'icône et son nom, le filtre par élément, le deuxième clic qui désélectionne, la combinaison des filtres et le reset, l'image card et l'image de secours, le groupe caché, `FilterGroup` et la carte portrait. `images.test.js` vérifie aussi que chaque valeur d'un filtre du jeu d'essai a son icône.

### Page 6 : fiches d'une epiphany et d'un artefact
Les maquettes BloodlineFeud et CityGrime reprennent la plupart des blocs de la fiche arme.

**Refactorisation d'abord, vérifiée par les tests existants**
Avant d'écrire les deux fiches, les morceaux de `WeaponDetail` qui servent aussi aux nouvelles fiches sont sortis en composants partagés, sans rien changer à l'affichage de l'arme :
- `EffectPanel` : le cadre avec le nom et le texte de l'effet. Le slider des raffinements de l'arme lui est passé en prop (`slider`). Sans slider, le nom et le texte sont plus serrés (8px au lieu de 18px), comme dans la maquette de l'epiphany ;
- `LoreSection` et `UsedBySection` : les sections « Lore » et « Used by » complètes (titre et cadre) ;
- `RelatedSection` : charge la liste de la catégorie et garde les fiches choisies par une fonction `match`. L'ancienne `RelatedWeapons` devient `match={(item) => item.attributes?.identity === data.identity}` ;
- le CSS correspondant suit chaque composant, `WeaponDetail.css` est supprimé, et le libellé gris « Type » devient `entry-hero__meta-label` dans `EntryHero.css`. `capitalize` (« weapon » → « Weapon ») rejoint `text.js`.

Une **refactorisation** change l'organisation du code sans changer ce qu'il fait. Pour le prouver, les 10 tests de la fiche arme ont été relancés **sans être modifiés** après le déplacement : ils passent tous. Ils portent sur ce que voit l'utilisateur (titres, textes, liens, slider), pas sur les noms des composants : c'est ce qui permet de réorganiser le code sans les réécrire.

**Jeu d'essai** : Bloodline Feud reçoit `"level": 70`. La maquette de l'epiphany n'a pas de slider : ses stats sont données à un seul niveau, affiché dans le badge « Lv. 70 » et le sous-titre. Ce niveau est une donnée de la fiche, pas un texte écrit dans le front. Aucune migration : les données de City Grime Alliance (`pieces`, `setEffect`, `levels`, `pieceStats`) étaient déjà dans le jeu d'essai.

**Front**
- **Deux modèles**, `EpiphanyDetail` et `ArtefactDetail`, ajoutés à la table `TEMPLATES` de `EntryPage`. Comme pour l'arme, chaque section n'apparaît que si ses données existent, « Last updated » reste caché et le lore n'est affiché que s'il existe (Bloodline Feud n'en a pas).
- **Options ajoutées aux composants existants** plutôt que de nouveaux composants, parce que les maquettes ne diffèrent que sur des détails :
  - `EntryHero` : `imageStyle` vaut `cover` (arme), `contain` (epiphany, image entière) ou `icon` (artefact : icône centrée sur un halo, en-tête de 400px). Les différences passent par des variables CSS (`--hero-min-height`, `--hero-mask-stop`), ce qui évite de réécrire les règles et leurs versions mobiles ;
  - `StatGrid` : `fluid`, des colonnes de 200px qui passent à la ligne (4 stats de l'epiphany, 2 par ligne sur mobile) ;
  - `RelatedEntries` : `variant` vaut `rarity` (lignes par rareté de l'arme), `contain` ou `icon` (grilles simples des deux nouvelles maquettes, sans colonne « 5★ ») ;
  - `EntryCard` : `icon` (icône de 64px centrée) ;
  - `TagBadge` : sans icône, la marge est égale des deux côtés (« Lv. 70 », « Artefact set »).
- **`PieceStats`** : le slider « Piece level » (`AnchorSlider`, ouvert sur le niveau maximum comme la maquette) et une carte par pièce. Chaque stat a une valeur par niveau dans les données. `formatStat` (dans `text.js`) écrit `12%` ou `2,646`. Les pièces sont des titres `h3` et leurs stats une liste `<dl>`, comme `StatGrid`.
- **« Related »** : même rareté pour l'epiphany (« Other 5★ epiphanies »), tous les autres sets pour l'artefact. La règle est donnée à `RelatedSection` par la fonction `match`.
- **Tests** : 79 tests front. Les nouveaux portent sur l'en-tête des deux fiches, les stats sans slider de l'epiphany, le niveau absent, le slider des pièces (valeurs au niveau 80 puis 20), les fiches similaires, l'artefact sans détail, `capitalize` et `formatStat`. Les 59 tests du back passent toujours avec le jeu d'essai modifié.

### Page 7 : fiche d'un personnage
La maquette Cinderella est la fiche la plus complexe : un en-tête plus grand, quatre onglets, et un onglet Profile en cinq sections. Elle a été faite en trois sous-étapes, chacune vérifiée dans le navigateur avant la suivante : en-tête et onglets, onglet Profile, puis les autres onglets.

**Jeu d'essai** (Cinderella, aucune migration, aucun code Java modifié : le seeder remplace tout `data` à chaque lancement)
- `alias: { "en": "Ashley" }` : le vrai nom du personnage, affiché sous le titre. Il est dans un champ à part et pas dans `entries.name`, pour que les cartes, la recherche et le fil d'Ariane gardent « Cinderella ».
- `levelStats` change de forme : `levels: [1, 20, 40, 60, 70, 80]` et une liste `{ "stat": "Base HP", "values": [...] }`, une valeur par niveau. C'est la forme des pièces d'un artefact. L'ancienne forme (`{ level, hp, atk, def }`) obligeait le front à connaître les clés `hp`, `atk`, `def` et à écrire « Base HP » lui-même ; maintenant le libellé vient des données.
- `skillLevel: 20` : le niveau des multiplicateurs, affiché dans le sous-titre « multipliers at skill level 20 ».

**Front**
- **`CharacterDetail`**, ajouté à `TEMPLATES` dans `EntryPage`.
- **`EntryHero`** reçoit trois options : `subtitle` (« Ashley »), la variante `portrait` (image verticale 376 × 512, en-tête de 520px, titre plus grand) et `children`, pour placer les onglets en bas de l'en-tête comme dans la maquette.
- **Badges de l'en-tête** : élément et rôle sont construits à partir des filtres de la catégorie (table `category_filters`). Le dossier des icônes (`elements`, `roles`) vient donc de la base. L'identité est ajoutée comme sur la fiche arme.
- **« Type Character »** à la place du « Title Cinderella » de la maquette, qui répétait le titre. « Last updated » reste caché.
- **`Tabs` et `TabPanel`** : l'onglet choisi est gardé dans l'état React (pas dans l'adresse), comme la maquette. Changer de fiche revient sur Profile, grâce à la `key` posée par `EntryPage`. Sous 640px, les onglets passent en grille de 2 × 2.
- **Onglet Profile** (`CharacterProfile`) :
  - `LevelStats` : `AnchorSlider` ouvert au niveau maximum et 3 cases dans un même cadre ;
  - `SkillCard` : le carré « ATK » et le libellé « Basic Attack » viennent de `SKILL_TYPES` dans `labels.js`, en attendant la décision sur la traduction (voir le plan) ;
  - Bonuses : `StatGrid fluid` réutilisé. La maquette a des cases de 180px au lieu de 200px, une différence trop faible pour ajouter une variante ;
  - `PsycheCard` : le sous-titre « P1 to P6 » est calculé à partir des données ;
  - Artwork : l'image `data.images.full`.
  Chaque section n'est affichée que si ses données existent : les 12 autres personnages n'ont pour l'instant que l'en-tête et les onglets.
- **Review, Build, Teams** : un seul composant `ComingSoon` (titre + phrase), qui servira aussi pour la page Guides. La maquette ne donne que des textes à remplir pour la Review (« [Strength 1] »). Plutôt qu'inventer une critique, l'onglet affiche « Review coming soon », comme Build et Teams.
- **Nouvelles couleurs** : `--color-skill`, `--color-skill-bg`, `--color-skill-border`, l'orange doux des compétences de la maquette.
- **Tests** : 96 tests front. Les nouveaux portent sur l'en-tête (alias, badges et leurs icônes), le changement d'onglet au clic et aux flèches (`Tabs.test.jsx`), le slider des niveaux (80 puis 1), les compétences et leurs multiplicateurs, le sous-titre sans niveau, les bonus, les psyches, l'artwork, les trois onglets « coming soon » et un personnage sans détail.

### Page Guides
Pas de maquette : la page reprend l'en-tête des pages de liste (`PageHero`) et le cadre `ComingSoon` des onglets de la fiche personnage. Avant, `/silver-palace/guides` affichait une 404, car « guides » était pris pour une catégorie par la route `:category`. Une route fixe `guides` a été ajoutée : React Router choisit toujours un chemin fixe avant un paramètre, quel que soit l'ordre des routes.

### Page 8 : accueil de Gamebase
La route `/` ne redirige plus vers `/silver-palace` : c'est la page d'accueil du site (maquette Main), faite en trois sous-étapes vérifiées une par une : le back, la mise en page, puis la page.

**Back (8a)** : migration **V8**, deux colonnes dans `games`
- `coming_soon BOOLEAN NOT NULL DEFAULT FALSE` : un jeu annoncé, sans base de données. Sa carte est grisée et n'est pas un lien, et `GET /api/games/{game}` répond **404** comme pour un jeu inconnu, pour ne jamais afficher une page de jeu vide. `DEFAULT FALSE` : Silver Palace, déjà en base, reste visible sans rien changer.
- `tagline` : la ligne courte sous le logo de la carte (« Characters · Tier list · Guides · Builds »). `description` existait déjà, mais c'est un texte plus long, celui de la page du jeu.
- **Tri** : `findAllByOrderByComingSoonAscNameAsc`, les jeux disponibles d'abord (`false` avant `true`), puis chaque groupe par nom. Trié seulement par nom, Genshin Impact passait devant Silver Palace. Une colonne `position` aurait aussi marché, mais elle n'était pas nécessaire.
- **Jeu d'essai** : `genshin-impact.json`, sans catégorie. Le seeder charge déjà tous les fichiers du dossier : ajouter un jeu n'a demandé aucun code.

**Mise en page (8b)**
- **`SiteLayout`**, deuxième mise en page à côté de `GameLayout` : même `AppShell`, mais la sidebar liste les jeux. La liste est chargée une fois et donnée à la page avec `<Outlet context>`. C'est une route sans `path`, qui sert aussi au login (page 10).
- **`SiteNav`** : Home, « All games 02 » (le nombre de jeux), les jeux avec leur miniature (lien pour un jeu disponible, texte et « Soon » pour un jeu à venir), puis About et Contact en texte, comme dans le footer, car ils n'ont pas encore de page.
- « All games » est un `Link` et pas un `NavLink` : `NavLink` ignore l'ancre `#games` et aurait marqué ce lien actif sur l'accueil, en même temps que Home.
- `.nav-link` sert maintenant aux deux sidebars : il est passé de `GameNav.css` à `global.css`.

**Page (8c)**
- **Hero** : le même dégradé que la maquette, déjà écrit dans `.hero-banner`. L'image de fond est la bannière du premier jeu disponible, lue dans les données, et pas un chemin écrit dans le CSS. Le titre utilise l'unité `cqi` (pourcentage de la largeur du bloc, grâce à `container-type`), comme la maquette.
- **`GameCard`** : une carte par jeu, dans l'ordre de l'API. « Database in preparation » est écrit dans le code, car c'est le même texte pour tous les jeux à venir.
- **What you'll find** et **Join Gamebase** : des textes du site, pas d'un jeu, écrits dans la page. Les 4 icônes sont ajoutées à `icons.jsx`, et `DiscordIcon` reçoit une taille (44px dans la tuile).
- **Maquette cassée** : la ligne `<a href="Auth.dc.html"</a>` est un bouton dont il ne reste rien. Il a été remplacé par « Create account », un bouton orange vers `/login` (décision validée). `/login` affiche la 404 jusqu'à la page 10.
- **Ancre `/#games`** : le navigateur descend jusqu'à une ancre quand il charge une page, mais pas quand React Router change la page sans la recharger. Le hook `useScrollToHash` le fait, appelé par la page qui contient l'ancre : son effet s'exécute après l'affichage, donc quand la section existe déjà. Il dépend de `location.key`, qui change à chaque clic, pour que « All games » redescende même quand l'adresse est déjà `/#games`. `ScrollToTop` ne remonte plus en haut quand l'adresse a une ancre. `scroll-margin-top` évite que la top bar, collée en haut, cache le titre de la section.
- **Reste à faire** : le footer écrit encore les jeux dans le code. Il est noté dans le plan, à faire avant la fin de l'étape 2.
- **Tests** : 108 tests front (hero et son image, cartes Live et Coming soon, cases, liens du compte et du Discord, ancre, `ScrollToTop`, `SiteNav`, `SiteLayout`, Guides) et 63 tests back (tri sur la vraie base, 404 d'un jeu à venir, JSON de `/api/games`, champs du jeu d'essai).

### Page 9 : tier list
Trois sous-étapes : la lecture côté back (9a), le jeu d'essai (9b), puis la page (9c).

**Back, lecture (9a)** : route `GET /api/games/{game}/tier-list`
- **Migration V9** : `tier_lists.intro` (la phrase sous le titre) et `tier_lists.patch` (« CBT2 »), plus une table **`tier_list_tiers`** : le libellé et la description de chaque tier (« SSS » = « Top of the meta »). Ce sont des textes à traduire et propres à un jeu : ils vont en base, pas dans le front. Une table par tier list, pour que chaque jeu explique ses tiers à sa façon. `UNIQUE (tier_list_id, tier)` sert aussi d'index pour la clé étrangère.
- **Enum `Tier`** (SSS, S, A, B, C, D) : l'ordre d'écriture de l'enum donne l'ordre d'affichage. Trié comme du texte, on aurait eu A, B, C, D, S, SSS. `@Enumerated(EnumType.STRING)` range le nom du tier en base, pas son numéro : ajouter un tier ne décale pas les valeurs déjà enregistrées.
- **Règle d'affichage** : un tier apparaît s'il a un libellé ou au moins une fiche. Une fiche placée dans un tier sans libellé ne disparaît donc pas.
- **Une seule tier list par page** : s'il y en a plusieurs, l'API renvoie la plus récente (`updated_at`). 404 si le jeu est inconnu, « Coming soon » ou sans tier list.
- **Requêtes** : `@EntityGraph` charge la fiche et sa catégorie avec les éléments, en une requête au lieu d'une par fiche (problème « N+1 »). Les attributs MongoDB (image `card`) sont lus une fois par catégorie, avec la méthode des listes, sortie d'`EntryService` dans `getListAttributes` pour ne pas la recopier.
- **Route** : `/{game}/tier-list` passe avant `/{game}/{category}`, car Spring préfère un morceau écrit en toutes lettres à une variable. Un test branche les deux controllers pour le vérifier. Conséquence : aucune catégorie ne peut s'appeler « tier-list ».
- **`hasTierList`** dans le détail du jeu (`existsByGameId`) : le front n'affichera le lien « Tier list » que si le jeu en a une. Cela remplace la règle « après la catégorie characters », qui écrivait un nom de catégorie dans le code.
- **Tests** : 84 tests back, dont 9 sur le service (ordre des tiers, ordre des fiches, tier vide, fiche sans libellé, une lecture MongoDB par catégorie, trois cas de 404), 3 sur la route et 6 sur la vraie base (tri, `existsByGameId`, colonnes V9, contrainte d'unicité).
- **Lien « Tier list »** (décision pour la 9c) : placé juste après la première catégorie, dans la sidebar et dans les tuiles. On garde l'ordre de la maquette sans écrire de nom de catégorie dans le code. Une colonne `position` sur `tier_lists` aurait été plus complète, mais elle demandait une migration de plus pour un seul lien.

**Jeu d'essai (9b)** : bloc `tierList` dans `silver-palace.json`, avec le classement de la maquette (13 personnages, 6 tiers), « CBT2 » et la date du 2026-11-25. La maquette précise que ce placement n'est qu'un exemple : il sera remplacé par le vrai classement.
- Les fiches sont données par leur **slug**, et la catégorie une seule fois pour toute la tier list. Le fichier reste lisible, et la tier list est chargée après les catégories, donc les fiches existent déjà.
- **Upsert par jeu et par titre** : la tier list garde son id. Ses tiers et ses fiches sont **remplacés** à chaque lancement, comme les filtres : rien ne pointe vers eux, et c'est plus simple que de comparer deux classements.
- **`flush()` après la suppression** : Hibernate envoie normalement les INSERT avant les DELETE. Sans `flush`, le nouveau « SSS » aurait été inséré pendant que l'ancien existait encore, et la contrainte UNIQUE l'aurait refusé.
- **La date est écrite dans le fichier** (`updatedAt`) au lieu d'être la date du jour, qui changerait à chaque redémarrage. Une date seule devient le début de la journée en UTC.
- **Erreurs claires** : un slug mal écrit, une catégorie inconnue ou une date absente arrêtent le chargement avec un message (« Tier list: entry 'heroo' not found… »), au lieu d'oublier une fiche sans rien dire.
- **Tests** : 88 tests back, dont 4 nouveaux sur le seeder (enregistrement, relance sans doublon avec le même id, classement remplacé, slug inconnu) et la vérification du vrai fichier (6 tiers dans l'ordre, 13 personnages classés chacun une fois).

**Page (9c)** : `TierListPage` sur la route fixe `tier-list`, placée comme `guides` avant `:category`.
- **Lien « Tier list »** (`gameLinks.js`) : affiché seulement si `hasTierList` est vrai, juste après la première catégorie (`splice(1, 0, …)`). Le bouton « Tier list » du hero de la page jeu suit la même règle. Sans tier list, la page affiche la 404 **sans appeler l'API**, puisque le jeu chargé par `GameLayout` le sait déjà.
- **Réutilisé** : `PageHero` (le titre et l'intro viennent de la tier list), `FilterGroup` pour « Highlight », `SectionHeading` (son numéro devient facultatif : « How we rank » n'en a pas), `CommunityStrip`, et `EntryCard` avec deux variantes. `small` est la petite carte de la maquette (image 256/300 cadrée sur le haut, badge et nom plus petits). `dimmed` est l'opacité 0.2 du filtre.
- **Nouveaux composants** : `TierRow` (la case de la lettre et la grille des cartes ; sous 640px, la lettre passe au-dessus) et `TierCard` (une carte de « How we rank »).
- **Highlight** pâlit les cartes au lieu de les cacher, comme la maquette : le classement reste lisible en entier. Le calcul des boutons de rareté, qui était écrit dans `CategoryPage`, est sorti dans `rarity.js` (`rarityOptions`, `matchesRarity`) et sert aux deux pages.
- **Couleurs des tiers** : six variables dans `tokens.css`. La classe `tier--sss` choisit la couleur, la classe `tier-swatch` l'applique. Le fond à 14 % de la maquette (`rgba(…, 0.14)`) est obtenu avec `color-mix(in srgb, couleur 14%, transparent)`, sans recopier chaque couleur en rgba. Ce sont des couleurs de design : les tiers possibles sont fixés par la base (SSS à D).
- **Liens des cartes** : la catégorie de chaque fiche vient de l'API (`entry.category`), et le lien n'existe que si cette catégorie a des pages détaillées (`hasDetails`), comme dans les listes.
- **Date** : `formatDate` (`text.js`) écrit « Nov 25, 2026 » avec `timeZone: 'UTC'`. Sans cette option, un visiteur en Amérique aurait vu la veille. « · Patch … » est caché si `patch` vaut null.
- **Petit écart avec la maquette** : la dernière ligne n'a pas de trait en bas, car le cadre de la liste en a déjà un. La maquette dessinait un double trait.
- **Tests** : 124 tests front, dont 13 sur la page (en-tête et date, ordre des tiers et des cartes, image `card` et image de secours, liens, Highlight, filtre caché, patch absent, How we rank, deux cas de 404, API injoignable, lien actif) et 3 sur `buildGameLinks` (sans tier list, avec une autre première catégorie, sans catégorie).

### Test de l'ancre `/#games` rendu stable
Le test a échoué une fois pendant la suite complète. React affiche d'abord la section (le « commit »), puis exécute les `useEffect`, dont celui qui appelle `scrollIntoView`. Il découpe son travail en tranches d'environ 5 ms : quand la machine est chargée (plusieurs fichiers de test en même temps), il fait une pause entre les deux. `findByRole` trouvait la section pendant cette pause, et l'`expect` passait avant l'effet. Le test attend maintenant l'appel avec `waitFor`. Le code de la page n'avait pas de bug, seul le test dépendait du moment. Vérifié par 5 lancements de suite de la suite complète, tous au vert.

### Footer : liste des jeux depuis l'API
La colonne « Games » du footer n'écrit plus les jeux dans le code : elle vient de `GET /api/games`, avec la même règle que la sidebar de l'accueil (un lien pour un jeu disponible, « Nom · Soon » en gris pour un jeu à venir). Un nouveau jeu en base apparaît sans toucher au front.
- **Le footer charge la liste lui-même**, avec `useApiData`, car il est aussi affiché sur les pages d'un jeu, dont `GameLayout` ne charge que le jeu. Pendant le chargement ou si l'API ne répond pas, la colonne n'a que son titre : la page affiche déjà son propre message d'erreur.
- **Tests** : `Footer.test.jsx` (lien et jeu à venir, API en erreur). Les tests qui vérifiaient « un seul appel à l'API » utilisent le helper `pageCalls` (`testData.js`), qui retire l'appel du footer. Les fausses réponses sont maintenant choisies selon l'adresse : une `Response` ne se lit qu'une fois.
- **Piste d'amélioration (éco-conception)** : sur l'accueil, `GET /api/games` est appelé **deux fois**, par `SiteLayout` (sidebar et page) et par le footer. La réponse est petite, mais c'est une requête et un travail serveur inutiles à chaque visite. Pistes : charger la liste une seule fois pour tout le site (une route parente commune aux deux mises en page, ou un contexte React), ou laisser le navigateur la garder en cache (en-tête `Cache-Control` côté back). Corrigé avant la fin de l'étape 2 avec un contexte React (voir « Liste des jeux chargée une seule fois »).

### Page 10 : connexion et inscription (affichage)
`LoginPage` sur `/login`, dans `SiteLayout` (sidebar des jeux, comme l'accueil). Affichage seulement : les formulaires seront branchés au back à l'étape 3.
- **Route fixe** `login`, placée dans `SiteLayout` : React Router la préfère à `/:game`, donc « login » n'est jamais pris pour un jeu.
- **L'onglet est dans l'adresse** : `/login?tab=signup` ouvre « Sign up » (`useSearchParams`, déjà dans React Router, sans nouvelle dépendance). Les liens « Create account » de l'accueil et « Create an account » du footer y mènent. L'adresse est la seule source de l'onglet : cliquer sur « Create an account » alors qu'on est déjà sur `/login` change bien l'onglet, car la page n'est pas recréée. Changer d'onglet remplace l'adresse (`replace`) au lieu d'en ajouter une à l'historique : le bouton « Retour » ramène à la page précédente, pas à l'onglet précédent.
- **Réutilisé** : `Tabs` et `TabPanel` de la fiche personnage, avec leur navigation au clavier. Une variante `fill` donne les deux colonnes égales de la maquette, sans écrire un deuxième composant. Le fond de la partie visuelle est la bannière du premier jeu disponible, comme le hero de l'accueil (`.hero-banner`).
- **Nouveaux composants** : `AccountBenefits`, la liste des trois avantages du compte, qui était écrite dans l'accueil et revenait dans le login (en ligne sur l'accueil, en colonne ici). `FormField`, un libellé et son champ, utilisé six fois et resservira à l'étape 3 et dans l'espace admin.
- **Pas de lien mort** : « Forgot password? », « Terms » et « Privacy Policy » n'ont pas encore de page, ils sont écrits en texte. Le bouton « Continue with Discord » est **désactivé** (`disabled`) jusqu'à l'étape 3 : il ne peut être ni cliqué ni atteint avec Tab, et un lecteur d'écran l'annonce comme indisponible. La maquette ne dessine pas cet état : il est plus pâle (`opacity: 0.5`), sans l'éclaircissement du survol.
- **Envoi** : `preventDefault()` empêche le navigateur d'envoyer le formulaire et de recharger la page. Rien n'est envoyé au back pour l'instant.
- **Écart de largeur** : le cadre garde le `max-width: 1080px` de la maquette. C'est un bloc de formulaire, comme les blocs de texte, et pas la zone de contenu de la page, qui reste sur toute la largeur.
- **Tests** : 132 tests front, dont 6 sur la page (onglet Log in par défaut et champs trouvés par leur libellé, `?tab=signup`, changement d'onglet au clic et avec le lien du bas, envoi sans appel à l'API, bouton Discord désactivé et absence de liens morts, avantages et image de fond).

### Liste des jeux chargée une seule fois (contexte React)
Avant, `GET /api/games` était appelé par `SiteLayout` **et** par le footer, puis à nouveau par le footer à chaque passage de l'accueil à la page d'un jeu, parce que le footer change de mise en page et est donc recréé.

**Le principe d'un contexte React**
- D'habitude, une donnée descend d'un composant parent à ses enfants par les props. Si un composant tout en bas (le footer) en a besoin, il faut la passer à chaque étage, même aux composants qui ne s'en servent pas.
- Un **contexte** est une valeur qu'un composant **fournit** à tout ce qui est affiché à l'intérieur de lui, à n'importe quelle profondeur. Un composant la **lit** avec `useContext`, sans passer par les props.
- Trois morceaux :
  1. `createContext(valeurParDéfaut)` crée le contexte (`api/gamesContext.js`) ;
  2. un composant **fournisseur** donne la valeur : `<GamesContext value={…}>` (`components/GamesProvider.jsx`) ;
  3. un hook lit la valeur : `useGames()`, qui appelle `useContext(GamesContext)`.
- Quand la valeur du fournisseur change (ici, quand la réponse de l'API arrive), React réaffiche tous les composants qui la lisent.
- C'est le même mécanisme que `<Outlet context>` de React Router, mais valable pour tout l'arbre et pas seulement pour la page enfant. Il servira à l'étape 3 pour l'**utilisateur connecté** : la sidebar, le footer, les favoris et l'espace admin auront tous besoin de savoir qui est connecté.

**Ce qui est fait**
- `GamesProvider` appelle `useApiData('/games')` une fois et fournit `{ data, error, loading }`. Il est placé **autour de toutes les routes**, dans `AppRoutes` : il n'est jamais recréé quand on change de page, même en changeant de mise en page. Il est dans `AppRoutes` plutôt que dans `App` pour que les tests des pages, qui affichent `AppRoutes`, l'aient aussi.
- `SiteLayout` et `Footer` lisent la liste avec `useGames()`. `SiteLayout` continue de la donner à l'accueil et au login avec `<Outlet context>`, une fois arrivée : ces pages n'ont pas changé. `GameNav` n'avait pas besoin de la liste.
- `gamesContext.js` et `GamesProvider.jsx` sont deux fichiers séparés : le plugin ESLint de rechargement à chaud (`react-refresh`) demande qu'un fichier de composant n'exporte que des composants.
- **En développement**, l'onglet Réseau montre encore deux appels, dont un annulé : `StrictMode` lance chaque effet deux fois pour détecter les effets mal nettoyés. En production (`npm run build`), il n'y en a qu'un.

**Tests** : 133 tests front. `GamesProvider.test.jsx` affiche l'accueil, vérifie un seul appel à `/api/games`, clique sur Silver Palace, puis vérifie que le footer de la page du jeu a toujours la liste, **toujours avec un seul appel**. J'ai vérifié que ce test sert à quelque chose : en remettant l'ancien footer (avec son propre appel), il échoue (2 appels au lieu de 1). `SiteLayout.test.jsx` attend maintenant un appel au lieu de deux, et `Footer.test.jsx` affiche le footer dans un `GamesProvider`.

### Bilan de l'étape 2

**Ce qui est livré**
| Élément | Détail |
|---|---|
| Front | React + Vite (JavaScript), React Router, CSS simple (`tokens.css`, `global.css`), aucune autre librairie ; ESLint sans erreur |
| Pages | 10 pages de la maquette (accueil, page jeu, listes, 4 types de fiches, tier list, login) + 2 pages sans maquette (Guides « Coming soon », 404) |
| Pages génériques | une seule `CategoryPage` pour les 5 listes, une seule `EntryPage` qui choisit son modèle (arme, epiphany, artefact, personnage) selon la catégorie |
| Composants | une quarantaine de composants réutilisés, un par élément répété de la maquette (sidebar, cartes, slider, onglets, footer…) |
| Mises en page | `GameLayout` (pages d'un jeu) et `SiteLayout` (accueil, login), sur le même `AppShell` |
| Back | 7 migrations Flyway (V3 à V9), 1 route en plus (`GET /api/games/{game}/tier-list`), champ `attributes` dans les listes, table `category_filters`, tables de la tier list remplies |
| Jeu d'essai | Silver Palace complété (élément, rôle et identité des 13 personnages, Cinderella et Bloodbath détaillés, tier list d'exemple) ; Genshin Impact en « Coming soon » |
| Images | 166 images déplacées avec `git mv` et renommées selon les slugs, vérifiées par un test |
| Tests | 133 tests front, 88 tests back (39 à la fin de l'étape 1) |

**Les choix importants et pourquoi**
- **Un nouveau jeu = des données, pas du code.** C'est la règle la plus structurante de l'étape. Tout ce qui change d'un jeu à l'autre vient de la base : forme des cartes (`card_style`), fiches cliquables ou non (`has_details`), filtres (`category_filters`), textes des pages (`intro`, `item_name`, `notice`, `tagline`), libellés des tiers, présence d'une tier list (`hasTierList`). Le front n'écrit aucun nom de catégorie. Preuve : Genshin Impact a été ajouté sans une ligne de code.
- **Une migration par besoin**, jamais de modification d'une migration déjà commitée (V3 à V9). Quand une contrainte CHECK devait accepter une nouvelle valeur, V7 l'a supprimée puis recréée.
- **Pages génériques** plutôt qu'une page par catégorie : 2 pages au lieu de 9, et chaque bloc de fiche n'est affiché que si ses données existent. Les fiches incomplètes du jeu d'essai restent donc propres, sans bloc vide.
- **Pas de requête « N+1 »** : une seule requête MongoDB par catégorie pour les attributs des listes, une seule requête pour les filtres de tout le jeu, `@EntityGraph` pour la tier list. Chaque cas est vérifié par un test Mockito.
- **Un seul endroit pour appeler l'API** (`api/client.js`) et un seul hook de chargement (`useApiData`), avec annulation de la requête si on quitte la page avant la réponse.
- **Filtrage dans le navigateur** : quelques dizaines de fiches par catégorie, donc pas d'appel à l'API à chaque lettre tapée.
- **Refactorisation vérifiée par les tests** (page 6) : les blocs de la fiche arme ont été sortis en composants partagés, et les tests existants sont passés sans être modifiés. C'est possible parce que les tests vérifient ce que voit l'utilisateur, pas le nom des composants.
- **Pas de donnée inventée** : quand la maquette n'a qu'un texte de remplacement (« [Strength 1] », « [Where to find] »), le bloc est caché ou affiche « Coming soon ».
- **Pas de lien mort** : les pages qui n'existent pas encore (About, Contact, Terms, Privacy, Forgot password) sont écrites en texte, le bouton Discord est désactivé, les jeux à venir ne sont pas des liens.

**Écarts avec la maquette** (tous validés ou expliqués dans les sections des pages)
| Écart | Raison |
|---|---|
| Contenu sur toute la largeur, sans `max-width: 1240px` | sur un écran de 1920px, la maquette laissait environ 220px vides de chaque côté |
| Badge et barre de rareté sur les cartes d'epiphany | cohérence avec les armes |
| Image des catalysts en 76px au lieu de 72px, icônes de rôle en 24px au lieu de 20px, cases Bonuses en 200px au lieu de 180px | différences presque invisibles, qui auraient demandé un réglage de plus |
| Filtre d'élément sans Ferrugo | les boutons viennent des données, et aucun personnage n'a cet élément |
| Effet des armes en texte simple (chiffres non colorés) | choix validé, plus simple à saisir pour l'admin |
| « Last updated » caché | aucune date de mise à jour en base |
| « Type Character » au lieu de « Title Cinderella » | la maquette répétait le titre |
| Onglet Review en « Coming soon » | la maquette ne contient que des textes de remplacement |
| Bouton cassé de l'accueil remplacé par « Create account » | il ne restait rien du bouton dans la maquette |
| Pas de double trait sous la dernière ligne de la tier list | le cadre de la liste en a déjà un |
| État désactivé du bouton Discord (opacité 0.5) | la maquette ne dessine pas cet état |

**Accessibilité** (détail dans la section Accessibilité ci-dessous)
- Focus toujours visible, avec un contraste d'au moins 3:1 quand le style natif est remplacé (recherche, slider, champs du login).
- Onglets au modèle ARIA (`tablist`, flèches, *roving tabindex*), sliders utilisables au clavier et annoncés (« R3 »).
- États annoncés : lien actif (`aria-current`), filtre choisi (`aria-pressed`), nombre de résultats (`aria-live`), bouton désactivé.
- Structure lisible par un lecteur d'écran : titres `h2` / `h3` dans l'ordre, listes `<ul>` et `<dl>`, texte alternatif pour les images de contenu et `alt=""` pour les images décoratives.
- Formulaire : vrais `<label>`, `autocomplete` sur chaque champ.
- Critères suivis : WCAG 2.2 et RGAA 4.1. Pas encore d'audit complet avec un outil (Lighthouse, axe) ni avec un vrai lecteur d'écran.

**Tests**
- **Front : 133 tests dans 22 fichiers** (Vitest + React Testing Library + jsdom, appels à l'API simulés) :
  - pages (80 tests) : accueil, page jeu, listes, fiches, tier list, Guides, login, avec les cas d'erreur (404, API injoignable, fiche sans détail) ;
  - composants (35 tests) : sidebar et burger, navigation, cartes, filtres, onglets au clavier, footer, retour en haut, mises en page, liste des jeux chargée une seule fois ;
  - fonctions et fichiers (une quinzaine) : client API, ordre des rubriques, formatage des textes et des dates, et `images.test.js`, qui vérifie que chaque image attendue par le jeu d'essai existe.
- **Back : 88 tests dans 10 classes** (JUnit 5) :
  - unitaires sur les services avec Mockito (33), sans base ;
  - controllers avec MockMvc (12) : codes HTTP, JSON, ordre des routes ;
  - repositories sur les vraies bases Docker (27) : tris, contraintes CHECK et UNIQUE, requêtes ;
  - jeu d'essai (15) : relance sans doublon, mises à jour, erreurs claires, contenu du vrai fichier ;
  - démarrage de l'application (1).
- **Vérification de bout en bout** de chaque page dans le navigateur, front et back lancés ensemble à travers le proxy Vite.
- **Test instable corrigé** : le test de l'ancre `/#games` dépendait du moment où React exécute ses effets ; il attend maintenant avec `waitFor`.

**Ce que j'en retiens**
- Écrire une règle simple (« des données, pas du code ») au début évite de la remettre en question à chaque page : la page 4 l'a fait naître, et toutes les pages suivantes l'ont suivie.
- Découper les grosses pages en sous-étapes vérifiées une par une (page 7, 8, 9) permet de trouver les problèmes tôt.
- Un test qui échoue « parfois » se corrige en comprenant pourquoi, pas en le relançant.

**Limites connues, à traiter plus tard**
- Traduction des colonnes PostgreSQL et de `labels.js` : à décider avant le passage en français (voir le plan).
- Classement d'exemple de la tier list à remplacer par le vrai avant la mise en ligne.
- Les formulaires du login ne sont pas encore branchés : c'est l'étape 3.

### Audit Lighthouse de la version de production
**Méthode** : Lighthouse dans Chrome, profil **mobile** (Lighthouse simule un téléphone de milieu de gamme et une connexion 4G lente), sur la version de production (`npm run build` puis `npm run preview`, le back derrière le proxy `/api`). 5 pages. Les rapports sont dans `docs/audits/avant/`.

**Scores avant corrections**
| Page | Performance | Accessibilité | Bonnes pratiques | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| Accueil `/` | 77 | 100 | 100 | 92 | 6,2 s | 0 |
| Personnages | 72 | 100 | 100 | 92 | 5,6 s | 0 |
| Fiche Cinderella | 87 | 100 | 100 | 92 | 2,8 s | 0 |
| Tier list | 48 | 100 | 100 | 92 | 7,5 s | 0,91 |
| Epiphanies | 46 | 100 | 100 | 92 | 6,1 s | 0,76 |

LCP (*Largest Contentful Paint*) : le temps avant que le plus grand élément visible soit affiché. Bon en dessous de 2,5 s. CLS (*Cumulative Layout Shift*) : à quel point la page « saute » pendant le chargement. Bon en dessous de 0,1.

**Causes trouvées**
- **SEO (92)** : pas de `robots.txt`. Le serveur renvoyait `index.html` à la place (une application React renvoie sa page pour toute adresse inconnue), et Lighthouse lisait ce HTML comme un robots.txt : 19 erreurs.
- **Images trop lourdes, la cause principale de la performance** :
  - fond `silver-palace.jpg` : 2560 × 1296, 695 Ko, présent sur presque toutes les pages (bannière) ;
  - epiphanies : fichiers de 512 px affichés en 177 px, environ 1,6 Mo de trop sur la liste ;
  - cartes des personnages (`_card`, 376 × 512) affichées en environ 140 px, sur la liste et la tier list (jusqu'à 600 Ko de trop) ;
  - `cinderella_full.webp` : 2048 px affichée en 345 px, 426 Ko de trop sur la fiche ;
  - `logo.webp` : 708 px pour un affichage de 30 px ;
  - images sans `width` ni `height` (logos des jeux, artwork) : le navigateur ne connaît pas leur taille avant de les recevoir.
- **CLS de 0,76 et 0,91** (Epiphanies, Tier list) : la zone `main.app-main` se décale quand les données arrivent. Pendant le chargement, la page n'a qu'une ligne « Loading… » et le footer remonte juste en dessous. Quand la liste arrive, tout le footer est poussé vers le bas.
- **Police bloquante** : la feuille de style de Google Fonts bloque l'affichage (450 à 1 330 ms), car le navigateur doit d'abord contacter un autre serveur.
- **JavaScript inutilisé** : environ 48 Ko du fichier JavaScript ne servent pas sur la page affichée, parce que toutes les pages sont dans un seul fichier. Les rapports comptent aussi le script d'une extension Chrome (41 Ko) : le prochain audit sera fait en navigation privée pour ne mesurer que le site.

**Corrections faites**
- `frontend/public/robots.txt` : toutes les pages peuvent être indexées, sauf `/api/` (des réponses JSON, pas des pages).

**Images réduites**
- **Outil** : `sharp`, ajouté en dépendance de développement. C'est une librairie Node qui redimensionne et encode en webp. Elle ne sert qu'au script, sur le poste du développeur, et n'est jamais envoyée au navigateur. J'ai écarté Squoosh (conversion à la main, image par image, à refaire à chaque ajout) et `cwebp` (à installer sur chaque poste, en dehors du projet).
- **Convention** : `<fichier>.<largeur>w.webp` à côté de l'original, par exemple `bloodline-feud.320w.webp`. Le point ne peut apparaître ni dans un slug ni dans une variante, donc le nom reste sans ambiguïté. **La base garde le chemin de l'original** : pas de migration, et le front calcule le chemin réduit avec une seule fonction, `resizedImage()` (`src/imageFiles.js`). Aucun nom de catégorie n'est écrit dans le code.
- **Script** `npm run images` (`frontend/scripts/resize-images.mjs`). Les dossiers à traiter viennent des fichiers du jeu d'essai, donc un nouveau jeu est pris en compte sans modifier le script. Les largeurs sont lues dans `imageFiles.js`, le même fichier que celui du front : elles ne sont écrites qu'à un seul endroit. Une version déjà à jour n'est pas refaite, et une deuxième exécution ne crée rien.
- **Un piège évité** : au premier essai, les images déjà plus petites que 320 px (armes en 256 px, artefacts en 128 px) devenaient **plus lourdes** une fois réencodées (armes : 507 Ko au lieu de 479). Le script copie maintenant l'original tel quel quand il n'est pas plus large que la taille demandée. Git ne stocke qu'une fois deux fichiers identiques, donc la copie ne prend pas de place dans le dépôt.
- **Les versions créées** (150 fichiers, commités comme les originaux) :

| Image | Version | Utilisée par | Gain |
|---|---|---|---|
| images des fiches (icônes et `_card`) | `.320w` | cartes des listes, « Related », tier list (`EntryImage`) | epiphanies : 1 609 Ko → 532 Ko ; cartes des personnages : environ 54 Ko → 32 Ko chacune |
| `_full` des personnages | `.640w` et `.1024w` | artwork, avec `srcset` | sur mobile : 438 Ko → environ 76 Ko |
| logo de Gamebase | `.128w` | sidebar, footer, login, image de secours, favicon | 8 Ko → 2 Ko |
| fonds `background/` | conversion unique en webp de 1920 px, qui remplace le jpg | bannières, cartes de l'accueil | Silver Palace : 695 Ko → 260 Ko ; Genshin Impact : 250 Ko → 180 Ko |

- **`srcset` et `sizes`** (artwork) : `srcset` donne la liste des fichiers avec leur largeur, et `sizes` la largeur affichée (« toute la largeur moins les marges jusqu'à 960 px, puis 900 px »). Le navigateur choisit lui-même le plus petit fichier suffisant, en tenant compte de la densité de l'écran : 640 px sur un téléphone, 1024 ou 2048 px sur un grand écran. Les images d'en-tête des fiches gardent l'original, car elles sont affichées en grand.
- **`loading="lazy"`** sur les images des cartes (`EntryImage`) et sur l'artwork : le navigateur ne charge une image que quand elle approche de la zone visible. Les cartes visibles au départ sont chargées tout de suite. Les images d'en-tête n'en ont pas, car elles sont visibles dès l'arrivée sur la page.
- **`width` et `height`** : sur l'artwork (2048 × 2048, la place est réservée avant l'arrivée du fichier) et sur les logos de Gamebase. Les logos des jeux sont des SVG venus de la base, avec des proportions différentes pour chaque jeu : leur cadre a maintenant une largeur et une hauteur fixes en CSS, et `object-fit: contain` y affiche le logo en entier. Les hauteurs choisies sont celles des logos actuels, donc l'affichage ne change pas. Les images des cartes n'ont pas été signalées : leur taille est déjà fixée par le CSS de la carte.
- **Jeu d'essai** : `banner` passe de `.jpg` à `.webp` dans `silver-palace.json` et `genshin-impact.json`. Le seeder met à jour la base au prochain démarrage en profil `dev`.
- **Tests (images)** : 134 tests front. `images.test.js` vérifie que chaque version réduite existe (un fichier caché volontairement est bien signalé par son nom), qu'aucune n'est orpheline et que les noms respectent la convention. Les tests des cartes, de la tier list et de la fiche personnage vérifient le chemin `.320w`, `loading="lazy"` et le `srcset`.

**CLS : la page ne saute plus pendant le chargement**
Deux causes, toutes les deux pendant le message « Loading… » :
1. **La colonne principale descendait, puis remontait.** Sur mobile, `.app-shell` est un conteneur flex sur deux lignes (`flex-wrap`) : la sidebar en haut, `main.app-main` en dessous, avec une hauteur minimale de 100vh. Par défaut (`align-content: stretch`), les lignes se partagent la hauteur libre. Pendant le chargement, la page est courte : la ligne de la sidebar s'étirait, et `main` commençait bien plus bas. Quand les données arrivaient, il n'y avait plus de hauteur libre et `main` remontait d'un coup. C'est exactement l'élément signalé par Lighthouse. Correction : `align-content: flex-start`, chaque ligne garde sa propre hauteur. Rien ne change sur ordinateur, où la sidebar et `main` sont sur la même ligne.
2. **Le bas de la page était poussé vers le bas.** Le bandeau communauté et le footer s'affichaient juste sous « Loading… », puis la liste arrivait au-dessus d'eux. Correction : la classe `loading-space` (`min-height: 100vh`) sur les cinq messages de chargement. Le bas de page est hors de l'écran pendant le chargement, et un élément qui bouge hors de l'écran ne compte pas dans le CLS.
- **Test** : jsdom ne calcule pas la mise en page, donc le test vérifie que le message de chargement de la liste porte bien la classe `loading-space`. La vraie mesure est le nouvel audit Lighthouse.

**Police Inter Tight hébergée par le site**
- Le fichier vient de Google Fonts (même version que celle utilisée jusqu'ici), mais il est maintenant servi par le site : `frontend/public/fonts/inter-tight-latin.woff2`, avec sa licence (SIL Open Font License, `OFL.txt`, qui autorise cette redistribution si la licence est jointe).
- **Un seul fichier de 44 Ko** : Inter Tight est une police **variable**, qui contient toutes les graisses dans le même fichier (`font-weight: 400 900` dans `styles/fonts.css`). Le site utilise 400, 500, 600, 700, 800 et 900. Avec des fichiers fixes, il en aurait fallu six.
- **Sous-ensemble « latin »** : l'anglais, et aussi les accents du français (é, è, à, ç, œ).
- **`font-display: swap`** : le texte s'affiche tout de suite avec la police de secours, puis passe en Inter Tight à l'arrivée du fichier. **`<link rel="preload">`** dans `index.html` : le téléchargement commence sans attendre la lecture du CSS.
- **Pas d'italique** : le seul italique du site (le lore) était déjà calculé par le navigateur, car l'ancienne adresse Google Fonts ne chargeait que l'italique 800, qui n'est utilisé nulle part. L'affichage ne change pas.
- **Pourquoi** : la feuille de Google Fonts bloquait l'affichage (450 à 1 330 ms dans l'audit), et chaque visite envoyait l'adresse IP du visiteur à Google, ce qui pose un problème de RGPD (ligne ajoutée dans `securite.md`).

**Découpage du code par page (`React.lazy`)**
- Dans `App.jsx`, chaque page est chargée avec `lazy(() => import('./pages/…'))` : Vite en fait un fichier JavaScript séparé, téléchargé seulement quand on ouvre la page, puis gardé par le navigateur.
- `<Suspense>` affiche le message de chargement (avec `loading-space`) pendant ce téléchargement. Il est placé dans `GameLayout` et `SiteLayout`, autour de `<Outlet>`, pour que la sidebar et le footer restent affichés.
- Les mises en page et la page 404 restent dans le fichier principal, car elles servent partout.
- **Résultat du build** : fichier principal 313 Ko → 275 Ko (87 Ko compressé). L'essentiel de ce qui reste, ce sont React et React Router, nécessaires sur toutes les pages. La fiche est le plus gros fichier de page (16 Ko), les autres font de 1 à 5 Ko.
- **Test adapté** : `SiteLayout.test.jsx` attend maintenant le fil d'Ariane avec `findBy`, car la page arrive un peu après la sidebar. Suite complète lancée 3 fois de suite : 135 tests au vert à chaque fois.

### Audit Lighthouse : avant / après
Même méthode que le premier audit (mobile, version de production, mêmes 5 pages), en navigation privée cette fois. Rapports dans `docs/audits/apres/`.

| Page | Performance | LCP | CLS | Speed Index |
|---|---|---|---|---|
| Accueil `/` | 77 → 77 | 6,2 s → 3,9 s | 0 → 0 | 1,9 s → 18,4 s (mesure faussée, voir plus bas) |
| Personnages | 72 → **86** | 5,6 s → 4,1 s | 0 → 0 | 1,9 s → 1,4 s |
| Fiche Cinderella | 87 → **96** | 2,8 s → 2,8 s | 0 → 0 | 6,0 s → 1,4 s |
| Tier list | 48 → **81** | 7,5 s → 5,0 s | **0,91 → 0** | 2,7 s → 1,4 s |
| Epiphanies | 46 → **89** | 6,1 s → 3,8 s | **0,76 → 0** | 1,7 s → 1,4 s |

- **Accessibilité et bonnes pratiques** : 100 → 100 sur les 5 pages. **SEO : 92 → 100** partout, grâce à `robots.txt`.
- **Ce qui a le plus joué** : le CLS (Tier list et Epiphanies passent de 0,9 et 0,76 à 0), et le poids des images (la liste des epiphanies charge 532 Ko d'images au lieu de 1,6 Mo). Plus aucune requête bloquante vers Google Fonts : seul le petit fichier CSS principal (3 Ko compressé) bloque encore l'affichage, ce qui est normal.
- **Ce qui reste signalé** :
  - les cartes en `.320w` sont encore un peu plus grandes que leur taille affichée sur un téléphone. C'est un choix : la même image sert aussi sur ordinateur, et on s'arrête là pour les cartes ;
  - environ 36 Ko de JavaScript inutilisé dans le fichier principal, surtout React Router, dont chaque page n'utilise qu'une partie ;
  - le LCP de toutes les pages est l'image de fond du hero, découverte tard (voir la suite).
- **Speed Index de l'accueil (18,4 s) : une mesure faussée, pas un défaut du site.** Le rapport montre que le navigateur n'a **rien affiché pendant 12,6 s**, pas même le fond sombre du site, alors que la page était entièrement chargée en 107 ms. Pendant ces 12 secondes, aucune tâche JavaScript ne tourne et aucune requête n'est en attente. Les captures d'écran du rapport sont blanches jusqu'à 11 s, puis toute la page apparaît d'un coup. Un navigateur ne dessine pas une page dont l'onglet ou la fenêtre n'est pas visible : c'était le premier audit de la série, lancé dans une nouvelle fenêtre de navigation privée. Le même phénomène se voit dans un rapport « avant » (fiche Cinderella : rien d'affiché pendant 3,5 s malgré une page chargée en 197 ms). Les 4 autres pages, qui ont exactement la même structure, affichent leur contenu en moins de 130 ms. L'audit de l'accueil est à refaire, fenêtre au premier plan.
- **Accueil, audit refait 3 fois, fenêtre au premier plan** : performance 89 et Speed Index 1,4 s à chaque fois. Le 18,4 s venait bien de la fenêtre en arrière-plan.

### Fond des heros en vraie image (LCP)
**Le problème** : sur toutes les pages, le LCP est l'image de fond du hero. C'était un `background-image` CSS dont le chemin vient de l'API (variable `--hero-image`). Le navigateur ne la découvre qu'après avoir reçu les données, rendu la page et appliqué le style, puis il la télécharge sans priorité particulière. Elle faisait aussi 1920 px sur un téléphone.

**La solution : le composant `HeroBackground`**
- Une vraie balise `<img>` à la place du fond CSS, avec :
  - `srcSet` : la version `.960w` (nouvelle, créée par `npm run images` dans les dossiers `background/`) et l'original de 1920 px, avec `sizes="100vw"`. Un téléphone reçoit le fichier de 960 px ;
  - `fetchPriority="high"` : l'image passe devant les autres téléchargements. C'est impossible avec un fond CSS ;
  - `alt=""` : l'image est décorative, un lecteur d'écran l'ignore.
- **Même rendu qu'avant** : `object-fit: cover` et `object-position: 70% 30%` font pour une image ce que `background-size: cover` et `background-position: 70% 30%` faisaient pour le fond. Le dégradé passe dans un calque au-dessus de l'image (`::after`).
- **Placement** : l'image est en `position: absolute` avec `z-index: -1`. Le bloc du hero (`.hero-banner`) a `isolation: isolate`, qui crée un nouveau « contexte d'empilement » : le `z-index: -1` place le fond derrière le contenu du hero, mais pas derrière le fond de la page. Le contenu des heros n'a donc besoin d'aucun style en plus.
- **Utilisé sur les 4 heros** : accueil, page jeu, `PageHero` (listes, Guides, tier list) et login. Sur le login, le deuxième dégradé (du bas vers le haut) est un `::after` du bloc visuel, lui aussi en `z-index: -1`, dessiné après le fond, donc au-dessus de lui.
- **Les petits fonds restent en CSS** (cartes de l'accueil, vignettes et bannière de la sidebar) : ils ne sont pas le LCP, et `imageVariable()` sert encore pour eux.
- **Tests** : `HeroBackground.test.jsx` (srcset, `fetchpriority`, `alt=""`, calque sans image), l'accueil et le login vérifient l'image de leur hero, et `images.test.js` vérifie que chaque fond de chaque jeu a sa version `.960w`.
- **Vérifié dans le navigateur** : rendu identique sur les 4 heros, et la version 960w est chargée sur mobile avec la priorité « High ».

### Audit Lighthouse final
Même méthode (mobile, version de production, navigation privée, fenêtre au premier plan). Rapports dans `docs/audits/final/`.

| Page | Performance | LCP | CLS | Speed Index |
|---|---|---|---|---|
| Accueil `/` | 77 → 77 → **84** | 6,2 s → 3,9 s → 4,6 s | 0 → 0 → 0 | 1,9 s → 18,4 s (faussé) → 1,4 s |
| Page jeu `/silver-palace` | — → — → **91** | — → — → 3,4 s | — → — → 0 | — → — → 1,4 s |
| Personnages | 72 → 86 → **93** | 5,6 s → 4,1 s → 3,0 s | 0 → 0 → 0 | 1,9 s → 1,4 s → 1,5 s |
| Fiche Cinderella | 87 → 96 → — | 2,8 s → 2,8 s → — | 0 → 0 → — | 6,0 s → 1,4 s → — |
| Tier list | 48 → 81 → **86** | 7,5 s → 5,0 s → 4,2 s | 0,91 → 0 → 0 | 2,7 s → 1,4 s → 1,4 s |
| Epiphanies | 46 → 89 → **94** | 6,1 s → 3,8 s → 3,0 s | 0,76 → 0 → 0 | 1,7 s → 1,4 s → 1,4 s |

Chaque case se lit « avant → après → final ». La série finale remplace la fiche Cinderella par la page du jeu : c'est sur elle que le fond du hero et le bloc « Latest character » comptent le plus. « — » : page non mesurée dans cette série.

- **Accessibilité, bonnes pratiques et SEO : 100 sur les 5 pages.** CLS de 0 partout.
- **Les scores varient de quelques points d'une mesure à l'autre**, sans aucun changement du code : Lighthouse simule un téléphone lent, et le résultat dépend aussi de ce que fait l'ordinateur au même moment. L'accueil a donné 89 trois fois de suite après l'audit « après » (fenêtre au premier plan), puis 84 dans la série finale. Pour comparer deux versions, il faut regarder les écarts nets (48 → 86 sur la tier list), pas un ou deux points.
- **Le fond des heros** : le LCP baisse sur les pages de liste (personnages 4,1 → 3,0 s, epiphanies 3,8 → 3,0 s, tier list 5,0 → 4,2 s). Il reste au-dessus de 2,5 s, car le chemin de l'image vient toujours de l'API : le navigateur doit d'abord télécharger le JavaScript et recevoir la réponse de l'API, et seulement ensuite il peut demander l'image.

### Dernières corrections
**Bloc « Latest character » (page jeu)** : l'audit final signalait `cinderella_full.webp` chargée en 2048 px, avec un gain estimé à 589 Ko. L'image reprend le `srcset` de l'artwork de la fiche (`fullImageSrcSet()` : 640w, 1024w, original de 2048 px). Son `sizes` décrit la largeur du bloc image : jusqu'à 911 px d'écran, le bloc est sur une seule colonne (`100vw` au plus) ; au-delà, il fait la moitié de la zone de contenu, soit `calc(50vw - 156px)` (l'écran moins la sidebar de 232 px et le padding de 2 × 40 px, divisé par 2). Si l'image n'est pas une `_full` (repli sur `card` ou sur l'icône), il n'y a pas de `srcset`, car ces versions n'existent pas. Test : `GamePage.test.jsx` vérifie le `srcset` et le `sizes`.
- **Image floue sur ordinateur, corrigée** : le CSS du bloc agrandit l'image 1,9 fois (`transform: scale(1.9)`, cadrage de la maquette). Le premier `sizes` donnait la largeur du bloc, pas la largeur réellement dessinée. Exemple sur un écran de 1440 px en densité 1 : bloc de 564 px, image dessinée sur environ 1 070 px. Le navigateur choisissait le fichier de 640 px, et chaque pixel de l'image était étiré sur près de 2 pixels de l'écran. L'original (2048 px) était net, car il donne environ 1,9 pixel d'image par pixel d'écran. La partie ordinateur du `sizes` est donc multipliée par 1,9 : `calc((50vw - 156px) * 1.9)`. Les téléphones gardent leur petite version, un choix assumé pour économiser les données.
- **Bannière de la sidebar sur mobile** : elle utilisait l'original de 1920 px (260 Ko), téléchargé à l'ouverture du menu burger. Sur mobile, elle utilise maintenant la version de 960 px (variable `--banner-image-small`, dans un `@media`). C'est le fichier que le hero vient de charger, donc le navigateur le reprend de son cache. Sur ordinateur, elle garde l'original, qui est aussi le fond du hero sur grand écran : un seul téléchargement pour les deux.
- **Faux problème : `cinderella_full` chargé 3 fois (1024w, 640w, 1024w).** Le `sizes` est un texte fixe : pour un même écran, le navigateur fait toujours le même choix. Deux choix différents pour la même image (et pour le hero : 960w, puis l'original) voulaient donc dire que la taille de l'écran émulé avait changé pendant le chargement. La paire du milieu correspondait à un écran d'ordinateur. L'hypothèse s'est confirmée : dans une nouvelle fenêtre privée, avec le mode téléphone activé **avant** de taper l'adresse, chaque image n'est chargée qu'une fois (`silver-palace.960w.webp`, un seul `cinderella_full`, aucun original). Rien de plus n'est téléchargé à l'ouverture du burger, et sur ordinateur le visage est net. À retenir pour les prochaines mesures dans DevTools : activer l'émulation avant de charger la page, et lire la colonne Initiator pour savoir qui demande un fichier.
- **Cartes des jeux de l'accueil (`GameCard`)** : même problème et même correction que la sidebar. Elles chargeaient l'original de chaque bannière, y compris sur téléphone, où les cartes sont visibles. Sur mobile, elles utilisent maintenant la version de 960 px (`--card-image-small`). Pour Silver Palace, c'est le fichier déjà chargé par le hero de l'accueil. Pour Genshin Impact, 960w pèse moins que l'original. Sur ordinateur, rien ne change.

**Un test instable rendu stable** : « affiche l'en-tête de l'arme » (`EntryPage.test.jsx`) échouait environ 2 fois sur 5.
- **Reproduction** : 4 suites lancées en même temps, pour charger la machine. Le problème était plus large que ce test : à chaque fois, c'était **le premier test** d'un fichier qui affiche une page (fiche, page jeu, Guides, liste, accueil, login, tier list) qui échouait, avec « Unable to find role=heading ». Le DOM affiché par l'erreur montrait encore « Loading… ».
- **Première hypothèse, écartée par la mesure** : le chargement des pages par `React.lazy`. Les précharger avant les tests n'a rien changé.
- **La mesure** (un test temporaire, retiré ensuite, qui chronomètre le temps entre l'affichage et l'apparition du titre de la fiche) : 370 ms au calme et jusqu'à 1 160 ms sous charge pour le premier test, contre 20 à 270 ms pour le suivant. La recherche elle-même (`getByRole`) ne prend que 1 à 4 ms. **Cause** : au premier test d'un fichier, le code de React, de React Router et de jsdom s'exécute pour la première fois, avant d'être optimisé par le moteur JavaScript. `findBy` attend 1 seconde par défaut : sur une machine occupée, il abandonnait juste avant que la page s'affiche.
- **Correction** : `configure({ asyncUtilTimeout: 5000 })` dans `setupTests.js`, une fonction de Testing Library (déjà installée). `findBy` et `waitFor` attendent jusqu'à 5 s. Un test qui passe ne devient pas plus lent, car `findBy` répond dès que l'élément apparaît. Seul un test réellement en échec met 5 s à le signaler.
- **Preuve** : sous la même charge (4 suites en même temps), 0 échec au lieu de 1 à 5 par suite. Puis la suite complète lancée 5 fois de suite : 138 tests au vert à chaque fois.

**Vignettes des jeux (sidebar de l'accueil)** : chaque vignette de 34 px chargeait l'original de la bannière (1920 px, 180 à 260 Ko). `npm run images` crée maintenant une version `.128w` des fonds, d'environ 3 Ko, et `SiteNav` l'utilise. 128 px suffisent jusqu'à un écran de densité 3 (34 × 3 = 102 px). `images.test.js` vérifie que chaque fond de chaque jeu a ses versions `.960w` et `.128w`.

### Bilan de l'étape 2
**Ce qui est fait**
- Les 10 pages de la maquette, plus la page 404 et Guides (« Coming soon »), branchées sur l'API. Les pages sont **génériques** : une seule page de liste et une seule page de fiche pour toutes les catégories. Les réglages de chaque catégorie (forme des cartes, filtres, liens) sont lus en base, jamais écrits dans le front : ajouter un jeu revient à ajouter des données, pas du code.
- Des composants communs (sidebar, top bar, heros, cartes, slider, onglets, footer), chacun écrit une seule fois et réutilisé.
- Accessibilité : focus visible, onglets au clavier, rôles ARIA, textes alternatifs, contrastes vérifiés (section Accessibilité plus bas).

**Performance : ce qui a été corrigé, dans l'ordre**
| Problème | Correction |
|---|---|
| pas de `robots.txt` (SEO 92) | `public/robots.txt` |
| images trop lourdes | versions réduites par `npm run images` (`sharp`) : `.320w` pour les cartes, `.640w`/`.1024w` pour l'artwork avec `srcset`, `.960w` et `.128w` pour les fonds, `.128w` pour le logo |
| page qui saute pendant le chargement (CLS 0,76 et 0,91) | `align-content: flex-start` et place réservée (`loading-space`) |
| police bloquante, et adresse IP envoyée à Google | Inter Tight hébergée par le site, un seul fichier variable de 44 Ko |
| JavaScript inutile sur chaque page | une page = un fichier (`React.lazy`) |
| LCP : le fond du hero découvert tard | `HeroBackground` : une vraie `<img>` avec `fetchPriority="high"` et `srcset` |
| petits fonds en taille originale | sidebar et cartes de l'accueil en `.960w` sur mobile, vignettes en `.128w` |

**Résultat** (mobile, Lighthouse) : performance de 46–87 avant, puis de 84 à 94 dans l'audit final selon la page. Accessibilité, bonnes pratiques et SEO à 100 partout, CLS de 0 partout. Les corrections faites après l'audit final (« Latest character », sidebar, cartes et vignettes) ne sont pas mesurées dans ce tableau.

**Ce que j'en retiens**
- **Mesurer avant de corriger** : deux problèmes signalés n'en étaient pas (le Speed Index de 18,4 s, avec la fenêtre en arrière-plan, et le triple chargement, à cause de l'émulation de DevTools). Le test instable, lui, ne venait pas de la cause que je supposais (`React.lazy`) : c'est la mesure qui a montré la vraie cause.
- **Un score varie de quelques points d'une mesure à l'autre** : on compare des écarts nets, sur plusieurs mesures.
- **Garder le rendu identique** : chaque optimisation a été vérifiée à l'œil (cadrage, dégradés, netteté du zoom de « Latest character »).

**Chiffres** : 139 tests front (Vitest + React Testing Library), lint propre (ESLint).

**Reste pour plus tard** (noté dans `plan-etape-2.md`) : remplacer la tier list d'exemple par le vrai classement avant la mise en ligne, et choisir comment traduire les textes stockés en PostgreSQL avant d'ajouter le français.

## Étape 3 : comptes utilisateurs (terminée)
Le plan, les décisions et leurs raisons sont dans `plan-etape-3.md`. L'étape est découpée en quatre sous-étapes : 3a back, 3b front, 3c favoris, 3d espace compte et RGPD.

### 3a : inscription, connexion et sécurité (back)
**Routes**
| Route | Accès | Réponse |
|---|---|---|
| `GET /api/auth/csrf` | public | 204 + cookie `XSRF-TOKEN` |
| `POST /api/auth/register` | public + CSRF | 201, 400 (champ invalide), 409 (pseudo pris) |
| `POST /api/auth/login` | public + CSRF | 200 + cookie `access_token`, 401, 429 |
| `POST /api/auth/logout` | public + CSRF | 204, cookie supprimé |
| `GET /api/me` | connecté | 200 avec pseudo, email, rôle, date de création |
| `/api/admin/**` | ADMIN | aucune route avant l'étape 4, la règle est déjà testée |

**Dépendances** : `spring-boot-starter-security`, `spring-boot-starter-security-oauth2-resource-server` (support JWT de Spring Security, avec l'encodeur et le décodeur Nimbus : pas de librairie JWT tierce) et, pour les tests, `spring-boot-starter-webmvc-test` (MockMvc avec les filtres de sécurité). `spring-boot-starter-security-test`, prévue dans le plan, n'a finalement pas été ajoutée (voir « Difficultés »).

**Migration V10** : `users.token_version` (`NOT NULL DEFAULT 0`, CHECK ≥ 0), `chk_users_email_lowercase` (la base refuse un email avec des majuscules), et `uq_users_username_lower`, un **index** unique sur `lower(username)` : « Bob » et « bob » ne peuvent pas coexister. Ce n'est pas une contrainte `UNIQUE`, parce qu'une contrainte n'accepte qu'une liste de colonnes, pas une expression.

**Comment marche la connexion**
1. Le front demande un token CSRF (`GET /api/auth/csrf`), puis envoie l'email et le mot de passe avec ce token.
2. `AuthService` vérifie la limite des tentatives, puis le mot de passe avec BCrypt.
3. `JwtService` crée un JWT signé en HS256, qui ne contient que l'id, le rôle, `token_version`, `iat` et `exp`. Il est posé dans un cookie `HttpOnly`, `SameSite=Strict`, valable 7 jours.
4. À chaque requête suivante, Spring Security lit le cookie, vérifie la signature, l'algorithme et l'expiration (`NimbusJwtDecoder`), puis `TokenVersionConverter` relit le compte en base : si le compte n'existe plus, ou si sa `token_version` ou son rôle a changé, le token est refusé.

**Les choix et pourquoi**
- **Token de 7 jours** : acceptable parce que `token_version` est vérifiée à chaque requête. On peut révoquer tous les tokens d'un compte à tout moment, au prix d'une requête SQL de plus par appel connecté.
- **Mot de passe : 12 caractères minimum, sans règle de composition.** La CNIL (délibération 2022-100) demande 50 bits d'entropie quand les tentatives sont limitées, et conseille la longueur plutôt que la complexité. 12 minuscules donnent déjà environ 56 bits. Le maximum est de **72 octets** UTF-8, pas 72 caractères : c'est la limite de BCrypt (« é » fait 2 octets, un emoji 4). La contrainte `@ValidPassword` compte les caractères avec `codePointCount` (un emoji = 1) et les octets avec `getBytes(UTF_8)`.
- **Énumération des comptes** : même message (« Invalid email or password. ») que l'email existe ou non, et même temps de réponse. Quand l'email est inconnu, BCrypt est quand même calculé sur un hash factice. Sinon, la réponse plus rapide trahirait un email inconnu. À l'inscription, un email déjà utilisé reçoit la même réponse 201 qu'une inscription réussie, et rien n'est créé. Le texte reste vrai dans les deux cas : « You can now log in with your email and password. »
- **Limite des tentatives sans dépendance** (`LoginAttemptService`) : une `ConcurrentHashMap` en mémoire, 5 échecs par email et 20 par IP, oubliés 15 minutes après le dernier échec.
  - La `Map` est bornée : nettoyage toutes les 5 minutes (`@Scheduled`) et 10 000 entrées au plus. Pleine, elle refuse les connexions plutôt que de désactiver la protection.
  - L'IP vient de `getRemoteAddr()`, jamais de `X-Forwarded-For`, que n'importe quel client peut écrire. À revoir derrière un proxy, à l'étape 5.
  - Le temps est donné par une `Clock`, que les tests avancent à la main.
- **Un cookie expiré n'est pas lu sur les routes publiques** : sinon Spring Security répondrait 401 à `GET /api/games`, et tout le site serait cassé tant que le navigateur garde ce cookie. De plus, un 401 supprime le cookie invalide.
- **Clé du JWT vérifiée au démarrage** : en base64 et d'au moins 32 octets, sinon le back refuse de démarrer avec un message qui donne la commande pour en générer une.
- **Erreurs** au format ProblemDetail, même pour les refus de Spring Security (401, 403), et 400 avec le champ en cause : `{ "errors": { "password": "must be at least 12 characters" } }`. La valeur envoyée n'est jamais recopiée dans la réponse.
- **`Secure` par profil** : vrai par défaut, faux seulement dans `application-dev.properties`. Si on oublie le réglage en production, le cookie reste sécurisé.

**Difficultés rencontrées et ce que j'en retiens**
- **Le support JWT de Spring Security désactive le CSRF** pour toute requête qui contient un token. C'est logique pour un token envoyé dans l'en-tête `Authorization`, qu'un autre site ne peut pas ajouter. Mais ici le token est dans un cookie, que le navigateur envoie tout seul : la protection CSRF reste nécessaire. Je l'ai trouvé en lisant le code compilé de `OAuth2ResourceServerConfigurer` (méthode `registerDefaultCsrfOverride`). La règle standard est remise par un post-processeur du filtre CSRF dans `SecurityConfig`. **J'ai vérifié que le test sert à quelque chose** : sans la correction, un `POST` connecté sans token CSRF passait les filtres (405 au lieu de 403).
- **L'outil `csrf()` de spring-security-test fausse les tests** : il remplace pour de bon le stockage du token CSRF (le cookie) par un stockage en session, dans le filtre partagé par tous les tests. Après le premier test qui l'utilisait, le vrai parcours du front (cookie + en-tête) échouait. Les tests utilisent donc le vrai mécanisme (`GET /api/auth/csrf`, puis le cookie et l'en-tête), et la dépendance n'a pas été ajoutée.
- **Plusieurs `Set-Cookie` dans une réponse** (token et CSRF) : `header().string()` ne lit que le premier. Les tests cherchent le cookie du token parmi tous les en-têtes.

**Tests** : 142 tests back (88 avant).
- `PasswordValidatorTest` (9) : 11 et 12 caractères, emojis comptés comme un caractère, 72 octets acceptés et 73 refusés (avec des « é » et des emojis), mot de passe jamais dans `toString()`.
- `LoginAttemptServiceTest` (8) : blocage au 5ᵉ échec, déblocage après 15 minutes, remise à zéro, limite par IP, email sans compte, nettoyage, table pleine.
- `JwtServiceTest` (3) : le token contient exactement `sub`, `role`, `ver`, `iat`, `exp`, pas l'email, HS256.
- `AuthServiceTest` (10, Mockito) : email en minuscules, hash enregistré, email déjà utilisé sans erreur ni création, pseudo pris, même erreur pour mauvais mot de passe et email inconnu, BCrypt toujours calculé, compte sans mot de passe, blocage, token révoqué.
- `SecurityIntegrationTest` (24, vrais filtres et bases Docker) : 401 sans cookie, 403 sans CSRF ou avec un faux token CSRF, CSRF actif même avec un token, attributs des cookies, mot de passe et hash jamais renvoyés, 429 au 6ᵉ essai, `X-Forwarded-For` ignoré, déconnexion, token expiré, modifié, signé avec une autre clé ou en `alg: none`, `token_version` dépassée, compte supprimé, 403 USER / 401 visiteur sur `/api/admin/**`, pages publiques avec un cookie expiré, mot de passe avec accents et emojis.

**Après la 3a** : `.env.example` précise comment générer `JWT_SECRET` (et que la valeur d'exemple n'est pas une clé), et `cookies.txt` est dans le `.gitignore`. C'est le fichier des tests `curl`, qui contient un token de connexion valable : il ne doit jamais partir sur GitHub.

### 3b : formulaires branchés et utilisateur connecté (front)
**Comment le front sait qui est connecté**
- **`UserProvider`** (sur le modèle de `GamesProvider`) appelle `GET /api/me` une seule fois, au chargement du site. Une réponse 401 veut dire « visiteur » : ce n'est pas une erreur. Ensuite, `login` et `logout` mettent la valeur à jour sans rappeler l'API.
- Les composants lisent `{ user, loading, login, register, logout }` avec le hook `useUser()`.
- **Le front ne voit jamais le token** : il reste dans le cookie `HttpOnly`, et rien n'est écrit dans le `localStorage`. Le navigateur l'envoie tout seul avec chaque appel à `/api`, car c'est la même origine.
- **Placement** : `UserProvider` est dans `App`, autour d'`AppRoutes`, alors que `GamesProvider` est dans `AppRoutes`. Les tests des pages affichent `AppRoutes` seul : ils voient un visiteur (valeur par défaut du contexte) sans appel `/api/me` à simuler. Les 16 fichiers de tests existants n'ont donc pas eu à changer.

**Envoi des données et CSRF**
- `sendJson(method, path, body)` (`api/client.js`) est le seul endroit qui envoie des données.
- Il lit le cookie `XSRF-TOKEN` avec `document.cookie`. S'il n'existe pas encore, il appelle d'abord `GET /api/auth/csrf`. Puis il recopie la valeur dans l'en-tête `X-XSRF-TOKEN`.
- Les erreurs du back arrivent en `ApiError`, avec `status`, le message et, pour une réponse 400, les erreurs par champ (`errors`).

**Formulaires (`LoginPage`)**
- **Champs contrôlés** : leur valeur est dans l'état React.
- **Mêmes règles qu'au back, avant l'envoi** (`authRules.js`), avec les mêmes messages :
  - 12 caractères comptés avec `[...password].length` (un emoji = 1) ;
  - 72 octets comptés avec `TextEncoder` ;
  - le format du pseudo ;
  - les conditions acceptées.

  La confirmation du mot de passe est la seule règle propre au front : elle n'est pas envoyée. Ces règles sont un confort, et le back les vérifie de nouveau.
- **Les erreurs** :
  - sous chaque champ, reliées par `aria-describedby` et `aria-invalid` (`FormField` reçoit `error`) ;
  - un message général avec `role="alert"` (mauvais identifiants, trop d'essais) ;
  - un message neutre pour une erreur 500 ou un back injoignable ;
  - le 409 « pseudo déjà pris » sous le champ Username.
- **Après l'inscription** : l'onglet « Log in » s'ouvre avec l'email déjà rempli et le message du back (`role="status"`).
- **Après la connexion** : `UserProvider` reçoit l'utilisateur, et la page redirige toute seule. La destination est la page qui avait demandé la connexion (`state.from`, écrit par `RequireAuth`), sinon `/account`. `state.from` vient de notre propre code, jamais de l'adresse : pas de redirection ouverte. Un utilisateur déjà connecté qui ouvre `/login` est aussi redirigé.
- **« Remember me »** est retirée (token de 7 jours dans tous les cas), et le texte d'aide devient « At least 12 characters ».
- `noValidate` : nos messages remplacent les bulles du navigateur, pour avoir le même texte partout.

**Autres composants**
- **`HeaderIcons`** : quand on est connecté, l'icône du compte est orange, mène à `/account`, et porte le pseudo dans `aria-label` (« My account (ashley) ») et dans `title`.
- **`RequireAuth`** : une page réservée envoie un visiteur sur `/login`. Il attend la réponse de `/api/me` avant de décider, pour ne pas rediriger un utilisateur connecté pendant le chargement. C'est un confort : c'est le 401 du back qui protège les données.
- **`AccountPage`** (`/account`), première version sans maquette : `PageHero`, puis pseudo, email et date d'inscription dans `StatGrid`, et le bouton « Log out ». Si la déconnexion échoue, la page le dit et ne fait pas croire que l'utilisateur est déconnecté. Elle sera complétée en 3c et 3d.

**Écarts avec la maquette**
- Les états d'erreur ne sont pas dessinés. Première version : en orange `#FF6B2C`. **Corrigé après vérification** : l'orange est déjà la couleur du focus, donc on ne distinguait plus un champ en erreur d'un champ sélectionné.
  - Les erreurs utilisent maintenant un rouge doux, `--color-error: #F07A7A` (`tokens.css`). Son contraste est de 7,2:1 sur le fond de page et de 7,0:1 sur le cadre du login, au-dessus des 4,5:1 du WCAG (1.4.3).
  - Un champ en erreur a une bordure rouge. S'il est sélectionné, sa bordure redevient orange, pour qu'on voie toujours où est le focus, et le message rouge reste dessous.
  - Le message dit l'erreur en texte, donc la couleur n'est pas la seule information (WCAG 1.4.1).
  - Chaque champ en erreur, case à cocher comprise, a `aria-invalid="true"`, et un test le vérifie.
- Le bouton d'envoi est plus pâle pendant l'envoi, comme le bouton Discord désactivé.

**Tests** : 168 tests front (139 avant), lint propre, suite lancée trois fois au vert.
- `LoginPage.test.jsx` (17) :
  - affichage, sans « Remember me » ;
  - connexion avec l'en-tête CSRF et l'email sans espaces, puis redirection vers le compte ;
  - 401, 429, 502 (message neutre), champ vide ;
  - déjà connecté redirigé ;
  - règles de l'inscription (12 caractères, 74 octets avec des « é », confirmation, conditions) ;
  - inscription avec un mot de passe à accents et emojis, puis onglet Log in prérempli ;
  - erreurs 400 et 409 sous leur champ ;
  - visiteur renvoyé de `/account` vers `/login`, puis retour à la page demandée.

  J'ai vérifié que le test de `state.from` sert à quelque chose : en forçant `/account` dans le code, il échoue.
- `authRules.test.js` (8) : mêmes cas que `PasswordValidatorTest` côté Java (emojis, octets, accents).
- `client.test.js` (+3) : en-tête CSRF, appel à `/api/auth/csrf` quand le cookie manque, 204 → `null`, erreurs par champ.
- `UserProvider.test.jsx` (2) : un seul appel à `/api/me` en changeant de mise en page, 401 = visiteur.
- `HeaderIcons.test.jsx` (2) et `AccountPage.test.jsx` (3) : icône orange avec le pseudo, détails du compte, déconnexion avec CSRF puis retour à l'accueil, échec de la déconnexion.

**Après la 3b** : la protection contre les redirections ouvertes est décrite plus en détail dans `securite.md` (A01, CWE-601), avec l'exemple du lien piégé et le test qui la vérifie.

### 3c : favoris
**Back**
| Route | Réponse |
|---|---|
| `GET /api/me/favorites` | 200, la liste (vide s'il n'y en a pas) |
| `GET /api/me/favorites/{game}/{category}/{slug}` | 200, `{ "favorite": true }` ou `false` ; 404 si la fiche n'existe pas |
| `PUT /api/me/favorites/{game}/{category}/{slug}` | 204 ; rien ne change si c'est déjà un favori |
| `DELETE /api/me/favorites/{game}/{category}/{slug}` | 204, même si ce n'était pas un favori |

- **Pas de migration** : la table `favorites` existe depuis V1, avec sa clé primaire `(user_id, entry_id)` et les `ON DELETE CASCADE` vers l'utilisateur et la fiche.
- **Entité à clé composée** : `FavoriteId` (`@Embeddable`, avec `equals` et `hashCode`), et `Favorite` (`@EmbeddedId`).
  - `@MapsId("entryId")` : la colonne `entry_id` sert à la fois à la clé et à la relation vers la fiche, elle n'est pas écrite deux fois.
  - Il n'y a pas de relation vers `User` : le service n'a besoin que de l'id lu dans le token.
- **L'utilisateur vient toujours du token** (`CurrentUser.id(jwt)`), jamais de l'URL. Il n'existe pas de route `/api/users/{id}/favorites`, donc on ne peut agir que sur ses propres favoris. C'est la protection contre la faille IDOR (A01) : un test vérifie que le `DELETE` d'un autre compte ne touche pas le favori.
- **PUT et DELETE plutôt que POST** : le favori a une adresse fixe, et envoyer deux fois la même requête donne le même résultat (on dit que l'opération est « idempotente »). Un double clic ne crée pas deux favoris, et la clé primaire l'interdirait de toute façon.
- **Une seule requête pour la liste** : une `@Query` JPQL avec `JOIN FETCH` charge en même temps la fiche, la catégorie et le jeu. Sans elle, 20 favoris coûteraient 61 requêtes (le problème « N+1 »). Le tri suit le site : par jeu, par catégorie (position), par rareté décroissante, puis par nom.
- **`EntryService.findEntry`**, rendue publique, est la même recherche que la fiche : mêmes messages 404 (jeu, catégorie ou fiche) pour la page d'une fiche et pour les favoris.
- **L'état « en favori » est une route à part** : `GET /api/games/...` reste public et donne la même réponse pour tout le monde.

**Front**
- **`FavoriteButton`**, sous le titre de chaque fiche (`EntryHero` reçoit la prop `favorite`, passée par les 4 modèles) :
  - c'est un bouton à bascule dans le style de `TagBadge`. `aria-pressed` dit s'il est enfoncé, et son nom reste « Favorite » dans les deux états : un lecteur d'écran annonce « Favorite, enfoncé ». Changer aussi le texte lui ferait dire deux fois la même chose ;
  - en favori : étoile pleine et bordure orange ;
  - **visiteur** : le clic mène à `/login`, puis ramène sur la fiche (même mécanisme `state.from` que la 3b). Aucun appel à l'API pour un visiteur ;
  - **connecté** : l'état de départ vient de `GET /api/me/favorites/...`. Le bouton est désactivé pendant le chargement et l'envoi, pour qu'un double clic n'envoie pas deux requêtes ;
  - **le bouton ne change qu'après la réponse du back** : si l'enregistrement échoue, il garde son ancien état et affiche une erreur. J'ai vérifié que le test sert à quelque chose : en changeant l'état avant la réponse, il échoue.
- **Page « My favorites »** (`/account/favorites`, réservée aux connectés, lien depuis « My account ») :
  - `PageHero`, un `SectionHeading` par jeu (avec un lien vers le jeu), puis un petit titre par catégorie et les cartes `EntryCard` ;
  - `groupFavorites` range la liste par jeu puis par catégorie, en gardant l'ordre du back ;
  - une carte de catalyst (catégorie sans fiche détaillée) n'est pas un lien, comme dans les listes ;
  - liste vide : le bloc « No favorites yet » des listes, avec un lien vers les jeux (`/#games`).
- **CSS partagé** : `.entry-grid` et `.empty-state` passent de `CategoryPage.css` à `global.css`. Chaque page est un fichier JavaScript chargé à la demande (`React.lazy`), donc le CSS d'une page n'est pas forcément là quand une autre page en a besoin.

**Tests**
- **Back : 155 tests** (142 avant).
  - `FavoriteServiceTest` (6, Mockito) : ajout avec l'id du token, ajouter deux fois = un seul favori, retrait, état, fiche inconnue (404 sans rien enregistrer), liste en une seule requête.
  - `FavoriteIntegrationTest` (7, vrais filtres et bases) : 401 sans connexion, 403 sans CSRF, parcours complet (ajout deux fois, liste, retrait deux fois), tri par rareté, IDOR entre deux comptes, 404, slug invalide → 400. Chaque test crée son propre jeu et le supprime ensuite. J'ai vérifié en base qu'il ne reste rien.
- **Front : 180 tests** (168 avant), suite lancée trois fois au vert.
  - `FavoriteButton.test.jsx` (6) : visiteur envoyé vers la connexion sans appel à l'API, `PUT` avec le token CSRF, `DELETE`, erreur sans changement d'état, désactivé pendant le chargement, place sous le titre.
  - `FavoritesPage.test.jsx` (6) : regroupement, liens, catalyst sans lien, liste vide, erreur, lien depuis le compte.

### 3d : espace compte et RGPD
**Back**
| Route | Corps | Réponse |
|---|---|---|
| `PUT /api/me/password` | `{ currentPassword, newPassword }` | 204 et un nouveau cookie ; 400 si le mot de passe actuel est faux ou le nouveau trop court ; 429 après trop d'échecs |
| `DELETE /api/me` | `{ password }` | 204 et le cookie effacé ; 400 si le mot de passe est faux ; 429 après trop d'échecs |

- **Pas de migration** : `token_version` existe depuis V10, et le `ON DELETE CASCADE` des favoris depuis V1.
- **Le mot de passe actuel est redemandé** pour les deux actions. Être connecté ne suffit pas : quelqu'un qui trouve un ordinateur resté ouvert, ou qui a volé le cookie, ne peut ni changer le mot de passe pour prendre le compte, ni le supprimer.
- **Il compte dans la limite des tentatives** de la connexion (`checkPassword` dans `AuthService`, avec l'email du compte et l'IP). Sinon un token volé permettrait d'essayer des mots de passe sans limite.
- **Mot de passe faux → 400, pas 401.** Un 401 veut dire « pas connecté », alors que l'utilisateur l'est. La réponse a la même forme qu'une erreur de validation (`errors.currentPassword`), donc le front l'affiche sous le champ, sans code particulier.
- **Changement de mot de passe** : `User.changePassword` change le hash et augmente `token_version` en même temps, pour qu'on ne puisse pas oublier l'un sans l'autre.
  - Tous les anciens tokens sont refusés : les autres appareils sont déconnectés.
  - Le nouveau token est créé après le changement, avec la nouvelle version : cet appareil reste connecté.
  - Pas de `save()` : l'entité est suivie par JPA dans la transaction, la modification est écrite en base à la fin.
- **Suppression réelle** (droit à l'effacement, RGPD article 17) : `userRepository.delete`.
  - La base supprime les favoris elle-même (`ON DELETE CASCADE`).
  - Les tokens du compte sont ensuite refusés, puisque `isTokenStillValid` ne trouve plus le compte : inutile d'augmenter `token_version` d'une ligne qui n'existe plus.
  - Le log ne garde que l'id, pas l'email d'un compte effacé.
- **Mot de passe dans le corps, même pour le `DELETE`** : une adresse finit dans les logs et dans l'historique du navigateur.

**Front**
- **Page « My account »**, deux nouvelles sections avec les titres `SectionHeading` et les champs `FormField` :
  - **Change password** : mot de passe actuel, nouveau, confirmation. Mêmes règles que l'inscription, vérifiées avant l'envoi (`changePasswordErrors`). Après la réussite, les champs sont vidés et un message dit que les autres appareils sont déconnectés ;
  - **Delete account**, en deux temps : le bouton « Delete my account » (`aria-expanded`) ouvre un formulaire qui redemande le mot de passe. Le focus va au champ, et « Cancel » le rend au bouton. Après la suppression, le site repasse en visiteur et revient à l'accueil.
  - Le bouton de suppression est en rouge doux (`--color-error`), avec un simple contour : une action qu'on ne peut pas annuler ne doit pas ressembler au bouton orange principal.
- **Pages légales** `/terms`, `/privacy` et `/legal`, publiques, dans `SiteLayout` :
  - une mise en page commune, `LegalPage` (en-tête `PageHero`, sections `LegalSection` avec les titres numérotés du site) ;
  - **toutes les informations à compléter sont dans un seul fichier**, `src/legalInfo.js`, et s'affichent telles quelles (`[À COMPLÉTER : …]`) tant qu'elles ne sont pas remplies, pour qu'aucun oubli ne passe inaperçu ;
  - **Privacy Policy** : chaque phrase décrit ce que fait vraiment le code (hash BCrypt, compteurs de 15 minutes, logs des échecs, polices hébergées par le site, deux cookies). Si le code change, la page doit changer aussi ;
  - **pas de bandeau cookies** : les deux cookies sont strictement nécessaires (connexion, protection CSRF), donc exemptés de consentement (article 82 de la loi Informatique et Libertés). Ils sont listés dans un tableau avec leur rôle et leur durée.
- **Liens** : dans le formulaire d'inscription, « Terms » et « Privacy Policy » s'ouvrent dans un nouvel onglet, pour ne pas perdre le formulaire déjà rempli. Un texte caché, « (opens in a new tab) », le dit au lecteur d'écran. Le footer reçoit les trois liens dans sa colonne « Gamebase » (pas de nouvelle colonne, la maquette n'en a pas).
- **Réutilisation** : les styles des formulaires (bouton d'envoi, messages) passent de `LoginPage.css` à `FormField.css`, et `formErrorState` (erreur de l'API → messages) de `LoginPage.jsx` à `formErrors.js`. La page du compte s'en sert aussi, et le CSS d'une page chargée à la demande n'est pas forcément là.

**Tests**
- **Back : 169 tests** (155 avant).
  - `AuthServiceTest` (+5, Mockito) : nouveau hash et version augmentée, mot de passe actuel faux (rien ne change, échec compté), blocage, suppression, suppression refusée.
  - `AccountIntegrationTest` (9, vrais filtres et bases) : 401 sans connexion, 403 sans CSRF, déconnexion des anciens tokens (même appareil et deuxième appareil) avec le nouveau cookie qui fonctionne, mot de passe faux → 400 sans le recopier, nouveau mot de passe trop court, limite des tentatives (429), suppression (compte et favoris comptés en base, cookie effacé, token refusé, connexion impossible), suppression refusée, corps vide.
  - J'ai vérifié que le test de déconnexion sert à quelque chose : sans `tokenVersion++`, il échoue. La base ne garde aucun compte ni jeu de test après les tests.
- **Front : 197 tests** (180 avant).
  - `AccountPage.test.jsx` (+8) : `PUT` avec le token CSRF et sans la confirmation, champs vidés, mot de passe actuel faux sous le champ, règle vérifiée avant l'envoi, suppression en deux temps et focus, `DELETE` avec le mot de passe dans le corps puis retour en visiteur, mot de passe faux, 429.
  - `LegalPages.test.jsx` (4), `Footer.test.jsx` (+1), `LoginPage.test.jsx` (liens vers un nouvel onglet), `authRules.test.js` (+4).

**Correction après vérification : le tableau des cookies sur téléphone.** Il avait une largeur minimale de 520 px et défilait horizontalement dans son cadre. Sur un téléphone, il fallait le faire glisser pour lire la troisième colonne.
- **Sous 640px**, chaque ligne devient une carte : les cellules passent les unes sous les autres (`display: block`), et chacune affiche le nom de sa colonne devant la valeur. Ce nom est dans l'attribut `data-label` et affiché par `td::before { content: attr(data-label) }`. La largeur minimale est retirée : au-dessus de 640px, les trois colonnes tiennent dans la page.
- **La vraie balise `<table>` est gardée**, mais `display: block` fait oublier à certains navigateurs (Safari, d'anciens Chrome) que c'est un tableau : le lecteur d'écran n'annoncerait plus la colonne de chaque cellule. Les rôles ARIA (`role="table"`, `row`, `columnheader`, `cell`) le redisent explicitement.
- **L'en-tête est caché à l'écran, pas supprimé** : il est masqué comme `.visually-hidden`, pas avec `display: none`, car le lecteur d'écran s'en sert pour annoncer la colonne.
- **Pas de doublon à l'oral** : le texte du `::before` a un texte de remplacement vide (`content: attr(data-label) / ""`), sinon le lecteur d'écran lirait le nom de la colonne deux fois. Un navigateur qui ne connaît pas cette écriture ignore la ligne et garde la précédente.
- Les noms des colonnes sont écrits une seule fois (`COLUMNS`), pour l'en-tête et pour les `data-label`. Test (`LegalPages.test.jsx`) : chaque cellule porte le nom de sa colonne. jsdom n'applique pas les `@media`, donc l'affichage en carte se vérifie dans le navigateur. Front : 198 tests.

### Bilan de l'étape 3
**Ce qui est fait**
- **Comptes** : inscription, connexion et déconnexion par email et mot de passe, avec un JWT dans un cookie `HttpOnly` de 7 jours. Le compte connecté est reconnu sur tout le site (icône orange, pages réservées).
- **Favoris** : un bouton sur chaque fiche, et une page « My favorites » rangée par jeu et par catégorie.
- **Espace compte** : détails du compte, changement de mot de passe, suppression du compte.
- **RGPD et mentions obligatoires** : pages Terms, Privacy Policy et Legal notice, sans bandeau cookies, car les deux cookies sont strictement nécessaires.
- **Reporté** (noté dans `plan-etape-3.md`) : la connexion Discord (une dépendance OAuth2 à ajouter) et les emails (mot de passe oublié, confirmation de l'adresse).

**Les choix de sécurité et pourquoi** (le détail, ligne par ligne, est dans `securite.md`)
| Faille (OWASP Top 10 2021) | Ce qui est fait | Pourquoi |
|---|---|---|
| A01 Broken Access Control | refus par défaut, `/api/admin/**` réservé à ADMIN ; CSRF (cookie + en-tête) sur chaque écriture ; l'utilisateur vient toujours du token, jamais de l'URL (IDOR) ; pas de redirection ouverte après la connexion | le cookie part tout seul avec chaque requête, même depuis un autre site ; une route avec un id dans l'adresse laisserait agir sur le compte d'un autre |
| A02 Cryptographic Failures | BCrypt pour les mots de passe ; JWT HS256 avec une clé d'au moins 256 bits, vérifiée au démarrage | une base volée ne donne pas les mots de passe ; une clé courte se devine |
| A03 Injection | requêtes Spring Data et JPQL à paramètres ; slugs validés ; token illisible en JavaScript (`HttpOnly`) | même une faille XSS ne pourrait pas voler le token |
| A04 Insecure Design | le token ne contient pas l'email ; les règles du front sont revérifiées par le back ; la table des tentatives est bornée ; le mot de passe n'est jamais dans une adresse | un JWT se lit sans la clé ; le navigateur peut être modifié par l'utilisateur |
| A05 Security Misconfiguration | `Secure` vrai par défaut ; CORS limité au front ; erreurs sans détail technique ; un cookie expiré ne casse pas les pages publiques | un oubli de réglage en production doit rester sûr |
| A07 Identification and Authentication Failures | 12 caractères minimum (CNIL), 72 octets maximum (BCrypt) ; 5 échecs par email et 20 par IP ; même réponse que l'email existe ou non ; `token_version` vérifiée à chaque requête ; mot de passe actuel redemandé pour le changer ou supprimer le compte | force brute, énumération des comptes, sessions qu'on ne pourrait pas couper |
| A08 Software and Data Integrity Failures | algorithme du JWT imposé : un token `alg: none`, modifié ou signé avec une autre clé est refusé | un token falsifié ne doit jamais passer |
| A09 Security Logging and Monitoring Failures | échecs et blocages dans les logs, jamais le mot de passe ; `toString()` des requêtes réécrit | voir une attaque sans créer une nouvelle fuite |

**Les pièges trouvés**
- **Le support JWT de Spring Security désactive le CSRF** dès qu'une requête contient un token. Ici, le token est dans un cookie, donc la protection reste nécessaire : elle est remise dans `SecurityConfig`, et un test prouve qu'elle sert.
- **`csrf()` de spring-security-test fausse les tests suivants** (il change le stockage du token CSRF pour tous les tests). Les tests suivent donc le vrai parcours du front.
- **Plusieurs `Set-Cookie` dans une réponse** : `header().string()` ne lit que le premier.
- **72 octets, pas 72 caractères** : c'est la limite de BCrypt. Un emoji compte pour 1 caractère, mais pour 4 octets.
- **Un cookie expiré qui casse tout le site** : il est maintenant ignoré sur les routes publiques.
- **Un orange qui cache les erreurs** : l'orange était déjà la couleur du focus, donc les erreurs sont passées en rouge doux.
- **Un mauvais mot de passe dans l'espace compte** doit répondre 400, pas 401 : l'utilisateur est bien connecté.
- **Un tableau qui défile sur téléphone** : il devient une liste de cartes, en gardant sa structure de tableau pour le lecteur d'écran.
- **Un commit manquant** : avant chaque sous-étape, je vérifie avec `git log` que la précédente est bien commitée.

**Tests** : 169 tests back (88 avant l'étape 3) et 198 tests front (139 avant), lint propre.
| Type | Outils | Ce qu'ils vérifient |
|---|---|---|
| Unitaires back (21) | JUnit 5, Mockito | `AuthService` (15), `FavoriteService` (6), avec la base simulée |
| Règles et outils back (20) | JUnit 5 | `PasswordValidator` (9), `LoginAttemptService` avec une horloge avancée à la main (8), `JwtService` (3) |
| Intégration et sécurité back (40) | MockMvc, vrais filtres de Spring Security, bases Docker | `SecurityIntegrationTest` (24), `FavoriteIntegrationTest` (7), `AccountIntegrationTest` (9) : 401, 403 sans CSRF, tokens falsifiés, IDOR, 429, suppression comptée en base |
| Front (59 de plus) | Vitest, React Testing Library, API simulée | formulaires, CSRF envoyé, erreurs sous les champs, redirections, favoris, espace compte, pages légales |

**J'ai vérifié que les tests importants servent à quelque chose** : chaque protection clé a été retirée une fois pour voir son test échouer (correctif CSRF, `state.from`, mise à jour du bouton favori après la réponse, `tokenVersion++`), puis le code a été remis. Les tests d'intégration créent leurs propres données et les suppriment : la base ne garde aucun compte ni jeu de test.

**Reste avant la mise en ligne** : remplir `frontend/src/legalInfo.js` (noté dans `plan-etape-2.md` et `plan-etape-3.md`).

## Étape 4 : espace d'administration des fiches (terminée)
Le plan, les décisions et leurs raisons sont dans `plan-etape-4.md`. Cinq sous-étapes : 4a premier admin et accès, 4b écriture des fiches (back), 4c formulaires (front), 4d journal et « Last updated », 4e contrôle de cohérence et bilan.

### 4a : premier admin et accès
**Comment on devient ADMIN**
- **Aucune route de l'API ne change un rôle**, et aucun compte admin n'est créé au démarrage. On s'inscrit normalement, puis on lance `backend/scripts/promote-admin.sql` dans le conteneur PostgreSQL (procédure Git Bash dans `admin.md`). Pour donner ce rôle, il faut déjà avoir accès au serveur.
- **Pourquoi pas un compte créé depuis `.env`** : le mot de passe serait écrit en clair sur le serveur, et le code qui crée un admin existerait en production. Ici, le mot de passe est choisi dans le formulaire et hashé par BCrypt, comme pour tout le monde.
- **L'email est une variable `psql`** (`-v email=…`, puis `:'email'` dans le script) : psql l'envoie comme une valeur texte échappée. Ce n'est pas du SQL construit en collant des chaînes.
- Le script augmente `token_version` : il faut se reconnecter pour recevoir un token avec le rôle ADMIN. `demote-admin.sql` fait l'inverse, et le token ADMIN est refusé tout de suite.
- `admin.md` recommande un **compte ADMIN dédié**, distinct du compte personnel (CNIL, comptes à privilèges).

**Logs des refus (A09)** : `SecurityErrorHandler` écrit un `WARN` pour chaque 401 ou 403 sur `/api/admin/**`, avec l'id du compte (ou `anonymous`) et l'IP. Le motif des routes admin est écrit une seule fois (`SecurityConfig.ADMIN_ROUTES`) : il sert à la règle d'accès et au log.

**Front**
- Route `/admin` dans `SiteLayout`, page `AdminPage` chargée à la demande : les jeux disponibles et leurs catégories (lecture seule). Les catégories viennent de `GET /api/games/{game}`, la route publique de la page jeu. Pour l'instant, les liens mènent aux listes publiques ; les listes à modifier arrivent en 4c.
- **`RequireAuth` reçoit une option `role`** (`<RequireAuth role="ADMIN">`) au lieu d'un deuxième composant `RequireAdmin` : la logique d'attente et de redirection vers `/login` n'est écrite qu'une fois.
- Un connecté qui n'est pas ADMIN voit la **page 404** : on ne lui dit pas que la page existe. Le lien « Admin » de « My account » n'apparaît que pour un ADMIN.
- **Limite connue** : le front ne peut pas cacher complètement l'espace admin. Le fichier JavaScript principal contient la route `/admin`, et la 404 de `/admin` garde la sidebar des jeux, alors qu'une adresse inconnue (`/abc`) a une sidebar vide. Ce n'est pas une faille : les données et les écritures sont protégées par le 403 du back.

**Tests** : 174 tests back (169 avant), 204 tests front (198 avant), lint propre.
- `SecurityIntegrationTest` (+5) : les deux scripts SQL sont **lus dans leur fichier et exécutés sur la vraie base** (`:'email'` remplacé par un paramètre JDBC). On vérifie la promotion avec un email tapé en majuscules, l'ancien token refusé, la règle ADMIN passée par le nouveau token, le retrait du rôle et les emails inconnus (rien ne change). Le log des refus est vérifié avec `OutputCaptureExtension`, et aucune ligne n'est écrite pour un refus hors de l'admin.
- `AdminPage.test.jsx` (6) : catégories d'un ADMIN, jeu « Coming soon » ignoré, erreur de chargement, 404 pour un USER sans appel à l'API, visiteur envoyé sur `/login`, lien « Admin » visible seulement pour un ADMIN.
- **J'ai vérifié que les tests servent à quelque chose** : sans le log du 403, ou sans la vérification du rôle dans `RequireAuth`, le test correspondant échoue.
- Les scripts ont aussi été lancés avec `psql` dans le conteneur, sur un email inconnu : `UPDATE 0`, rien n'a changé.

**Correction après vérification** : un **visiteur** sur `/admin` voit maintenant la page 404, lui aussi, au lieu d'être envoyé sur `/login`. La redirection disait qu'une page existait à cette adresse. `RequireAuth` vérifie donc le rôle avant de regarder si quelqu'un est connecté, et les pages sans rôle (`/account`) gardent la redirection. Le test du visiteur vérifie la 404 et l'absence du formulaire de connexion.

### 4b : écriture des fiches (back)
**Routes** (rôle ADMIN, CSRF sur les écritures)
| Route | Réponse |
|---|---|
| `GET /api/admin/games/{game}/{category}/{slug}` | 200, la fiche avec `shortName`, `releaseDate`, `updatedAt`, `version` et `data` |
| `POST /api/admin/games/{game}/{category}` | 201 ; 400 (champ en cause) ; 404 (jeu, catégorie) ; 409 (slug pris) |
| `PUT /api/admin/games/{game}/{category}/{slug}` | 200 ; 400 ; 404 ; 409 (version dépassée) |
| `DELETE /api/admin/games/{game}/{category}/{slug}` | 204 ; 404 |

**Migration V11** : `entries.updated_at` (sans `DEFAULT`, sinon toutes les fiches auraient la date de la migration), `entries.version` (`DEFAULT 0`, `chk_entries_version`) et la table `audit_events` (`fk_audit_events_user` en `ON DELETE SET NULL`, `chk_audit_events_action`, deux index). `entry_id` n'a pas de clé étrangère : la trace d'une fiche supprimée doit rester.

**Ordre des écritures (`AdminEntryService`)** : « PostgreSQL décide, MongoDB suit ».
- **Création et modification** : la ligne PostgreSQL et l'événement d'audit, `saveAndFlush` pour que les erreurs de contraintes arrivent tout de suite, puis le document MongoDB. Si MongoDB échoue, l'exception sort de la méthode `@Transactional` et Spring annule PostgreSQL.
- **Compensation** : après une écriture MongoDB réussie, le service enregistre auprès de la transaction l'action qui la défait (`TransactionHooks.afterRollback`). Si PostgreSQL annule ensuite, l'ancien contenu est remis, ou le document est supprimé s'il n'existait pas. La compensation n'est enregistrée qu'après une écriture réussie : si MongoDB a échoué, il n'y a rien à défaire.
- **Suppression** : PostgreSQL seulement dans la transaction (les favoris et les places dans les tier lists partent avec, `ON DELETE CASCADE`), puis MongoDB **après** le commit (`TransactionHooks.afterCommit`). Au pire, il reste un document orphelin, invisible.
- Un échec de compensation ou de suppression MongoDB est écrit en `ERROR` avec les trois slugs : le contrôle de cohérence (4e) le retrouvera.
- `TransactionHooks` est une petite classe à part, plutôt qu'un appel direct à `TransactionSynchronizationManager` dans le service, pour que les tests unitaires la remplacent par un mock et vérifient ce qui est enregistré.

**Les autres choix**
- **Deux DTO d'écriture** au lieu d'un : `EntryCreateRequest` contient le slug, `EntryUpdateRequest` la version. Le slug ne peut pas être modifié, puisqu'il n'est même pas dans le DTO de modification.
- **Verrou optimiste** : le service compare la version du formulaire à celle de la base (409 si elle diffère). `@Version` sur `Entry` couvre en plus le cas de deux enregistrements au même instant : Hibernate écrit `UPDATE … WHERE version = ?`, et `GlobalExceptionHandler` transforme son exception en 409.
- **Rien ne change, rien n'est écrit** : si les champs envoyés sont ceux de la base, pas d'`UPDATE`, pas de nouvelle date, pas d'événement d'audit.
- **Le journal est écrit dans la même transaction** : `AuditService.record` est en `Propagation.MANDATORY`, donc Spring refuse de l'appeler hors d'une transaction. Une modification et sa trace sont validées ou annulées ensemble. `changed_fields` contient les noms des champs modifiés (`name, data`).
- **`@ValidEntryData`** parcourt `data` : clés sûres (pas de `$` ni de `.`), 10 niveaux, environ 100 000 caractères, nombres sur 64 bits, images sous `images`. Le message dit où est l'erreur (`levelStats[1]: …`), mais ne recopie jamais une clé refusée : Bean Validation interprète `{…}` et `${…}` dans les messages.
- **Jeu d'essai** : `DevDataSeeder` laisse telle quelle une fiche dont `updated_at` n'est pas vide (ligne et document) et l'écrit dans les logs. Sinon chaque redémarrage en `dev` effacerait le travail de l'admin.
- **`updatedAt`** est ajouté à la fiche publique (`EntryDetailDto`), pour « Last updated » (4d).

**Difficultés rencontrées et ce que j'en retiens**
- **Les erreurs du corps arrivaient sans leur champ.** Les routes admin ont des contraintes sur leurs `@PathVariable` (les slugs) **et** un `@Valid @RequestBody`. Spring valide alors toute la méthode d'un coup, et les erreurs du corps arrivent dans une `HandlerMethodValidationException`, pas dans la `MethodArgumentNotValidException` habituelle. La réponse était « request: keys must… », sans `errors.data`. `GlobalExceptionHandler` range maintenant ces erreurs par champ (`ParameterErrors`), avec la même forme que les autres formulaires. Trouvé grâce au test d'intégration, en affichant la réponse.
- **MockMvc relance les exceptions non gérées** au lieu de répondre 500 comme le vrai serveur. Un gestionnaire général (`@ExceptionHandler(Exception.class)`) répond maintenant 500 avec un message fixe et écrit le détail dans les logs. Spring choisit toujours le gestionnaire le plus précis, donc les 400, 404 et 409 ne changent pas.
- **Les messages par défaut de Bean Validation sont traduits** selon la langue de la machine (« ne doit pas être nul » sur mon poste). Le test vérifie donc le champ en erreur, pas le texte de `@NotNull`. À voir avec le passage au français : le back renvoie déjà ces messages dans la langue demandée par le navigateur.
- **Simuler un commit qui échoue après MongoDB** : le test appelle le service dans une transaction (`TransactionTemplate`) qu'il annule lui-même (`setRollbackOnly`). La méthode du service rejoint cette transaction, et l'annulation déclenche la vraie compensation.
- **Simuler MongoDB en panne** : `@MockitoSpyBean` remplace le dépôt MongoDB par un « espion », qui appelle le vrai dépôt sauf quand le test lui demande de lancer une exception.

**Limite connue** : la taille de `data` est vérifiée après la lecture du JSON par Jackson. Un corps énorme serait donc lu en entier avant d'être refusé. Le risque est faible, puisque seuls les ADMIN atteignent ces routes. Une limite sur la taille des requêtes pourra être posée à l'étape 5, sur le serveur ou le proxy.

**Tests** : 213 tests back (174 avant).
- `EntryDataValidatorTest` (11) : fiche réaliste acceptée, `$where`, `a.b`, clé de 65 caractères, clé jamais recopiée (`${1+1}{evil}`), chemin d'erreur dans une liste, 10 niveaux acceptés et 11 refusés (objets et listes), taille, images (adresse externe, `javascript:`, SVG, `../`), nombre géant, slug avec `_`.
- `AdminEntryServiceTest` (12, Mockito) : ordre PostgreSQL → audit → MongoDB → compensation, slug pris, MongoDB en panne sans compensation, compensations d'une création et d'une modification, version dépassée, champs modifiés et date de l'horloge, `data` inchangé sans écriture MongoDB, aucun changement sans écriture, compensation qui échoue sans exception, suppression MongoDB seulement après le commit, fiche inconnue.
- `AdminEntryIntegrationTest` (15, vrais filtres et bases) : 401, 403 USER et 403 sans CSRF sur chaque route ; parcours complet (création, fiche publique avec `updatedAt`, modification, 409 d'un vieux formulaire, suppression, journal) ; slug pris ; 404 ; 400 avec les champs ; mass assignment ; MongoDB en panne à la création et à la modification ; trois transactions annulées (création, modification, suppression) ; favoris et tier list vidés ; journal gardé après la suppression du compte ; `chk_audit_events_action`.
- `DevDataSeederTest` (+1) : une fiche modifiée par l'admin n'est pas écrasée, les autres suivent le fichier, et le log le dit.
- **J'ai vérifié que les tests importants servent à quelque chose** : sans le `return` du seeder, ou sans l'enregistrement de la compensation, les tests correspondants échouent.

**Vérification à la main** (curl) : création 201, modification 200, version dépassée 409, `data` avec `$where` refusé (400), suppression 204 puis 404 sur la fiche publique, journal en base (CREATE, UPDATE, DELETE avec le pseudo de l'admin), 403 pour un compte USER avec le log `WARN`, et jeu d'essai qui ne touche plus une fiche modifiée par l'admin.

### 4c : formulaires de l'admin (front)
**Pages** (toutes derrière `RequireAuth role="ADMIN"`, chargées à la demande)
| Adresse | Contenu |
|---|---|
| `/admin/:game/:category` | la liste en tableau (image, nom et slug, rareté, « Last updated », lien « Edit »), la recherche, « New entry ». Les tuiles de `/admin` y mènent maintenant |
| `/admin/:game/:category/new` | le formulaire vide, avec « Copy structure from… » |
| `/admin/:game/:category/:slug/edit` | le formulaire rempli, puis la suppression |

- **Un seul formulaire** (`EntryForm`) pour la création et la modification, pour toutes les catégories et tous les jeux. Le contenu propre à la catégorie est la zone JSON (police à chasse fixe, `JSON.stringify(data, null, 2)`).
- **Pourquoi les segments fixes ne posent pas de problème** : `/admin/silver-palace/weapons/new` pourrait aussi correspondre à la route `/:game/*` (avec `game = "admin"`). React Router classe les routes, et un segment fixe (`admin`, `new`) passe toujours avant un paramètre.
- **Le jeu et sa catégorie** sont chargés par un petit hook, `useGameCategory`, avec la route publique `GET /api/games/{game}`. Les pages admin sont dans `SiteLayout`, qui n'a pas le jeu de `GameLayout`. Jeu ou catégorie inconnus : page 404.

**Vérifications dans le navigateur, avant l'envoi** (`adminRules.js`, mêmes règles et messages que le back)
- slug (création seulement), nom obligatoire, tailles des colonnes, rareté entière ≥ 1, chemin d'image (`/images/…webp`) ;
- **`JSON.parse` sur `data`**, qui doit être un objet (pas une liste ni une valeur seule). Si le JSON est invalide, rien n'est envoyé, et le message du navigateur (souvent avec la position de la faute) est affiché sous la zone.
- Ces règles sont un confort : le back revérifie tout, y compris ce que le navigateur ne contrôle pas (noms de clés, profondeur, taille).

**Erreurs du back**
- 400 : un message sous chaque champ. Pour `data`, le chemin donné par le back est gardé tel quel (`levelStats[1].values: …`), sans majuscule ajoutée, pour qu'on le retrouve dans le JSON (`dataErrorText`).
- 409 à la création (slug pris) : sous le champ Slug, comme le pseudo pris à l'inscription.
- 409 à la modification (version dépassée) : message général et bouton « Reload entry (discards your changes) ». Recharger change la `key` du composant, qui est recréé et relit la fiche avec sa nouvelle version.
- Après un enregistrement, le formulaire reprend la fiche renvoyée par le back, **avec sa nouvelle version**. Sans ça, un deuxième enregistrement serait refusé comme un conflit. Un test le vérifie (versions 3 puis 4 envoyées).

**Aides**
- **Chemin de l'image** : à la création, il suit le slug (`/images/<jeu>/<catégorie>/<slug>.webp`) tant que l'admin ne l'a pas changé lui-même. **Aperçu** avec `EntryImage` : si le fichier n'existe pas, on voit le logo estompé. Un chemin qui ne respecte pas la règle n'est jamais mis dans `src`.
- **« Copy structure from… »** (création) : une liste des fiches de la catégorie. « Copy data » lit la fiche choisie par la route admin (la liste ne contient qu'une partie de `data`) et remplit la zone JSON. Un message rappelle de changer les valeurs.
- **« View entry »** : lien vers la fiche publique, ou vers la liste pour une catégorie sans fiches détaillées (catalysts), pour ne pas mener à une 404.

**Suppression en deux temps**, comme celle du compte : « Delete this entry » (`aria-expanded`) ouvre une confirmation qui rappelle que la fiche sera retirée des favoris et des tier lists. Le focus va sur **« Cancel »**, le choix sans danger. Après la suppression, retour à la liste avec « … was deleted. ».

**Error boundary** (`EntryErrorBoundary`) autour du modèle de fiche dans `EntryPage`
- Un `data` valide pour le serveur peut avoir une forme que le modèle React n'attend pas (un texte à la place d'une liste). Sans protection, l'erreur remonte et React vide toute la page.
- C'est un composant **classe**, le seul du projet : React n'a pas de hook pour attraper les erreurs d'affichage (`getDerivedStateFromError`, `componentDidCatch`).
- La fiche affiche alors son nom, le lien de retour et un message. Le détail va dans la console.

**Ajouts en dehors des pages**
- **Back** : `updatedAt` dans la liste publique (`EntrySummaryDto`), pour la colonne « Last updated ». La date était déjà publique sur la fiche, donc aucune nouvelle donnée n'est exposée.
- **CSS partagé** : le tableau qui devient une liste de cartes sous 640px (Privacy Policy) passe dans `global.css` sous le nom `.data-table`, et l'admin l'utilise aussi. Le bouton rouge (`.btn-danger`), la rangée de boutons (`.btn-row`) et la police des `<button class="btn">` sortent de `AccountPage.css`. Chaque page est chargée à la demande, donc le CSS d'une page n'est pas forcément là pour une autre.
- **`FormField`** reçoit `multiline` (`<textarea>`) et `help` (texte d'aide relié au champ par `aria-describedby`, avec l'erreur).

**Tests** : 231 tests front (204 avant), 213 tests back, lint propre, suite front lancée trois fois au vert.
- `adminRules.test.js` (10) : slug (tiret bas, majuscules, `a--b`, 101 caractères), slug ignoré en modification, nom, rareté (0, 4.5), image (adresse externe, `javascript:`), JSON invalide, liste, `null`, corps de création et de modification, valeurs à partir de l'API, chemin d'erreur de `data`.
- `AdminCategoryPage.test.jsx` (5) : tableau (nom, slug, rareté, date, « Never », `data-label`, liens), recherche par nom et par slug, liens depuis `/admin`, catégorie inconnue, USER → 404 sans appel à l'API.
- `AdminEntryPage.test.jsx` (11) : création avec CSRF et corps exact, puis page de modification ; JSON invalide refusé sans envoi ; erreurs 400 sous les champs ; 409 sous le slug ; « Copy structure from… » ; modification avec la version, puis la nouvelle version au deuxième envoi ; 409 et rechargement ; suppression en deux temps avec CSRF ; « Cancel » rend le focus ; fiche inconnue ; USER → 404 sans appel à `/api/admin`.
- `EntryPage.test.jsx` (+1) : modèle qui plante → nom, lien de retour et message, pas de page blanche. **J'ai vérifié que le test sert à quelque chose** : sans l'error boundary, il échoue.
- `EntryControllerTest` : `updatedAt` dans le JSON de la liste.

**Vérification dans le navigateur** : liste et recherche, création avec copie de la structure, JSON cassé bloqué avant l'envoi, `$where` refusé par le back, 409 entre deux onglets avec « Reload entry », pas de faux conflit, « View entry », suppression en deux temps, 404 pour un visiteur et pour un USER, version mobile (cartes, aperçu, `/privacy` et « My account » inchangés).

### 4d : journal « Recent changes » et « Last updated »
**Back : `GET /api/admin/audit`** (rôle ADMIN, lecture seule)
- Les **50 derniers événements**, du plus récent au plus ancien. La requête est dérivée du nom de la méthode : `findTop50ByOrderByCreatedAtDescIdDesc`. `Top50` donne la limite, le tri utilise l'index `idx_audit_events_created_at` créé en V11, et l'id départage deux événements au même instant.
- **`AuditEventDto`** : pseudo, action, les trois slugs, noms des champs modifiés, date. **Ni l'id du compte ni l'id de la fiche** : la page n'en a pas besoin (minimisation des données). Le pseudo est celui recopié au moment de l'action, donc il reste affiché après la suppression du compte.
- Dans `AuditService`, à côté de l'écriture : le journal a un seul service, pour l'écriture comme pour la lecture.

**Front : « Recent changes » sur `/admin`**
- Un tableau `.data-table` (des cartes sous 640px), avec les colonnes Date, Admin, Action (« Created », « Edited », « Deleted »), Entry, Changed fields.
- **Heure en UTC**, écrite « Nov 28, 2026, 18:30 UTC » (`formatDateTime`). Plusieurs changements peuvent arriver le même jour, et le mot « UTC » évite de prendre l'heure pour l'heure locale.
- **Lien vers la page de modification seulement si la fiche existe encore.** La liste va du plus récent au plus ancien : le premier événement rencontré pour une fiche est son dernier état. Si c'est une suppression, aucun lien, ni sur cette ligne ni sur les plus anciennes. Une fiche supprimée puis recréée retrouve son lien.

**« Last updated » sur les 4 fiches**
- À l'endroit des maquettes, à côté de « Type ». Les 4 modèles écrivaient chacun « Type » de la même façon : un composant **`EntryMeta`** remplace ces 4 copies.
- **Caché si `updatedAt` vaut `null`** : une fiche du jeu d'essai, jamais modifiée par l'admin, n'affiche pas de date inventée. C'est la raison pour laquelle V11 n'a pas de `DEFAULT now()`.
- Date dans une balise `<time dateTime>`, comme la tier list.

**Privacy Policy**
- Le journal des admins est décrit dans « What we collect » : pseudo, numéro de compte, action, fiche, noms des champs (pas leur contenu), date.
- La base légale est l'intérêt légitime : savoir qui a changé le contenu, pour corriger une erreur ou un abus (article 6(1)(f)).
- La conservation est d'**un an**. Il fallait aussi corriger une phrase devenue fausse : si un admin supprime son compte, le journal garde son pseudo (pas son email) jusqu'à la fin de l'année. Le compte, lui, est bien supprimé tout de suite.
- **Limite connue** : la purge automatique après un an n'existe pas encore (« Plus tard » du plan). Elle doit être faite avant que le journal ait un an, sinon la page ne décrit plus ce que fait le code.

**Tests** : 217 tests back (213 avant), 238 tests front (231 avant), lint propre, suite front lancée trois fois au vert.
- `AuditServiceTest` (2, Mockito) : DTO dans l'ordre du dépôt, liste vide.
- `AdminEntryIntegrationTest` (+2) : visiteur 401, USER 403 ; après une création puis une modification, les deux événements en tête dans le bon ordre, avec `changedFields`, et sans `userId` ni `entryId`.
- `AdminPage.test.jsx` (+3, et un test complété) : tableau des changements (heure UTC, action, champs, lien), fiche supprimée sans lien, pseudo d'un ancien admin, journal vide, erreur de chargement ; un USER ne charge pas le journal.
- `EntryPage.test.jsx` (+3) : « Last updated » affiché avec `<time>`, caché pour `null`, présent aussi sur la fiche personnage.
- `text.test.js` (+1) : `formatDateTime`, y compris minuit (00:05, et pas 24:05).

**Vérification dans le navigateur** : 401 pour un visiteur sur `/api/admin/audit`, « Recent changes » (ordre, heure UTC, champs modifiés, pas de lien pour une fiche supprimée), nouvelle modification en tête, « Last updated » seulement sur les fiches modifiées, paragraphe de la Privacy Policy, 404 pour un USER sans appel au journal, version mobile.

### 4e : contrôle de cohérence et purge du journal
**Purge du journal après un an** (prévue dans « Plus tard », avancée ici)
- La Privacy Policy annonce que le journal des admins est gardé **un an**. Sans purge, la page aurait cessé d'être vraie au bout d'un an. C'est le principe de **limitation de la conservation** du RGPD (article 5) : une donnée personnelle (ici le pseudo et le numéro de compte d'un admin) n'est pas gardée plus longtemps que nécessaire.
- **`AuditService.purgeOldEvents`**, tâche planifiée avec `@Scheduled(cron = "${gamebase.audit.purge-cron}", zone = "UTC")`. `@EnableScheduling` était déjà en place pour le nettoyage des tentatives de connexion.
- **L'heure est réglable** dans `application.properties` : `gamebase.audit.purge-cron=0 0 3 * * *`, chaque nuit à 3 h UTC. Une expression cron de Spring a 6 champs, le premier étant les secondes. Une expression mal écrite empêche le back de démarrer : l'erreur se voit tout de suite, et pas au moment de la purge.
- **Une seule requête** : `@Modifying @Query("DELETE FROM AuditEvent e WHERE e.createdAt < :limit")`. Une méthode dérivée `deleteByCreatedAtBefore` aurait d'abord chargé chaque ligne en mémoire, puis l'aurait supprimée une par une. La requête utilise l'index `idx_audit_events_created_at` de V11.
- **« Un an » suit le calendrier** : `OffsetDateTime.now(clock).minus(Period.ofYears(1))`. Avec « 365 jours », le 29 février 2028 donnerait le 1er mars 2027, et les événements du 28 février 2027 seraient supprimés un jour trop tôt.
- La `Clock` de l'application rend la date testable, comme pour les tokens et « Last updated ».
- **Une ligne `INFO` à chaque passage**, même quand rien n'est supprimé (`Audit purge: 0 event(s) older than … deleted`). On voit ainsi que la tâche tourne vraiment.
- Si le back est arrêté à 3 h, la purge du lendemain supprime tout ce qui a dépassé un an : rien n'est oublié.

**Contrôle de cohérence : `GET /api/admin/consistency`** (rôle ADMIN, lecture seule)
- Les deux bases n'ont pas de transaction commune. L'ordre des écritures et la compensation (4b) laissent au pire un document orphelin, mais une compensation qui échoue à son tour peut laisser les bases en désaccord. Ce contrôle les compare.
- **On ne lit que les clés** :
  - PostgreSQL : une requête JPQL qui crée directement le record (`SELECT new me.gamebase.dto.EntryKeyDto(g.slug, c.slug, e.slug) …`), sans charger les entités ;
  - MongoDB : une `@Query` avec projection (`fields = "{ 'game': 1, 'category': 1, 'slug': 1 }"`), donc `data` n'est jamais lu. Un document peut peser 100 Ko.
- **`ConsistencyService`** met les clés de chaque base dans un `Set` et garde celles qui n'existent pas de l'autre côté. Un `Set` évite de reparcourir toute la liste pour chaque clé. Le record `EntryKeyDto` compare ses trois champs : un même slug dans une autre catégorie n'est pas la même fiche.
- La réponse contient le nombre de fiches et de documents comparés, les **documents orphelins** (document sans fiche) et les **fiches sans document**.
- **Le contrôle ne corrige rien** : supprimer des données doit rester une décision de l'admin. `admin.md` décrit les deux corrections d'un orphelin :
  - recréer la fiche avec le même slug, et le document est réutilisé ;
  - ou le supprimer avec `mongosh`.
- **Le log `WARN` ne donne que le nombre d'orphelins**, pas leurs slugs. Un document créé à la main dans MongoDB peut contenir n'importe quel texte, et un retour à la ligne ajouterait une fausse ligne dans les logs (CWE-117).

**Une découverte en écrivant le contrôle** : 89 des 110 fiches du jeu d'essai n'ont **pas** de document MongoDB (tous les catalysts, 32 armes sur 38, presque tous les artefacts et epiphanies). C'est voulu : l'API affiche ces fiches avec `data: {}`. Une « fiche sans document » n'est donc pas une erreur en soi, alors que le plan la jugeait plus grave qu'un orphelin. L'affichage tient compte de cette différence :
- **les orphelins** sont la vraie incohérence : leur nombre est en rouge doux (avec un texte qui dit le problème, pas seulement la couleur) et ils sont listés dans un tableau `.data-table`, sans lien puisque la fiche n'existe pas ;
- **les fiches sans document** sont une information : une liste repliée (`<details>`, élément HTML natif, accessible au clavier sans code en plus), dont chaque fiche mène à sa page de modification.

**Front : section « Data consistency » sur `/admin`**, sous « Recent changes ». Le contrôle est relancé à chaque ouverture de la page (deux petites requêtes). Un USER voit la page 404 et ne fait aucun appel.

**Tests** : 228 tests back (217 avant), 241 tests front (238 avant), lint propre.
- `AuditServiceTest` (+3, horloge fixe) : limite exacte d'un an et log avec le nombre, log aussi à 0, 29 février 2028 → 28 février 2027. **J'ai vérifié que le test sert à quelque chose** : avec `Period.ofDays(365)`, il échoue.
- `ConsistencyServiceTest` (4, Mockito) : bases cohérentes ; un orphelin et une fiche sans document trouvés, avec le log qui donne le nombre mais pas le slug ; même slug dans une autre catégorie ; pas d'alerte quand il n'y a pas d'orphelin.
- `AdminEntryIntegrationTest` (+4, vraies bases) :
  - purge : événements datés par PostgreSQL (`now() - interval '2 years'`), celui de 2 ans part, celui de 11 mois reste ;
  - 401 / 403 sur le contrôle ;
  - orphelin créé à la main avec `MongoTemplate`, puis détecté, avec une fiche sans document ; la correction en recréant la fiche fait disparaître l'orphelin ;
  - suppression MongoDB qui échoue **après** le commit (espion `@MockitoSpyBean`) : 204, la fiche est supprimée, l'orphelin est détecté. C'est exactement le cas prévu par le plan.
- `AdminPage.test.jsx` (+3, et un test complété) : bases cohérentes ; orphelin en tableau sans lien et fiches sans document repliées avec leur lien ; erreur de chargement ; un USER n'appelle pas le contrôle.

**Vérification dans le navigateur** : 401 pour un visiteur, 404 sans appel pour un USER, liste des 89 fiches sans document avec leurs liens. Un orphelin `ghost-blade` créé avec `mongosh` a été détecté (en rouge, `WARN` dans les logs), puis corrigé en recréant la fiche. La purge a été lancée chaque minute pour le test : 1 événement supprimé, puis 0. Version mobile vérifiée.

### Bilan de l'étape 4
**Ce qui est fait**
- **Premier admin** : inscription normale, puis script SQL lancé sur le serveur (`promote-admin.sql`). Aucune route de l'API ne donne le rôle ADMIN.
- **Écriture des fiches** : création, modification et suppression d'une fiche dans les deux bases (ligne `entries` et document `entry_details`), dans un ordre choisi pour qu'une panne laisse au pire un document orphelin, avec une compensation si PostgreSQL annule.
- **Formulaires** : liste en tableau avec recherche, formulaire commun à toutes les catégories (champs communs, aperçu de l'image, éditeur JSON, « Copy structure from… »), suppression en deux temps, error boundary sur les fiches publiques.
- **Traçabilité** : journal `audit_events` dans la même transaction, section « Recent changes », « Last updated » sur les fiches, Privacy Policy, purge après un an.
- **Contrôle de cohérence** entre les deux bases.
- **Reporté** (« Plus tard » du plan) : modifier les jeux, catégories et tier lists ; schéma JSON par catégorie ; envoi de fichiers images ; double authentification des admins ; historique complet des versions d'une fiche.

**Les choix importants et pourquoi**
| Choix | Pourquoi |
|---|---|
| Rôle ADMIN donné par un script SQL, pas par l'API | il faut déjà avoir accès au serveur ; un bug de l'application ne peut pas donner les droits |
| « PostgreSQL décide, MongoDB suit » : PostgreSQL avec `flush`, puis MongoDB, puis le commit ; suppression MongoDB après le commit | pas de transaction commune aux deux bases ; on choisit l'ordre pour que la panne la moins grave (un orphelin invisible) soit la seule possible, et le contrôle de cohérence la retrouve |
| Compensation enregistrée auprès de la transaction (`TransactionHooks`) | une version très simple du modèle « saga » : chaque écriture MongoDB a une action qui la défait |
| Slug non modifiable, jeu et catégorie lus dans l'adresse | le slug est la clé des deux bases et le nom des images ; le corps ne peut pas déplacer une fiche (mass assignment) |
| Éditeur JSON commun plutôt qu'un formulaire par catégorie | un seul formulaire pour tous les jeux, aucune dépendance ; le serveur vérifie tout (`@ValidEntryData`) |
| Choix d'une image existante, pas d'envoi de fichiers | aucune surface d'attaque liée aux fichiers (SVG piégé, traversée de répertoire), versions réduites et test des images conservés |
| Verrou optimiste (`version`, 409) | deux admins ne peuvent pas écraser leurs modifications sans le savoir |
| Journal dans la même transaction (`Propagation.MANDATORY`), sans clé étrangère vers la fiche, pseudo recopié | pas de modification sans trace, et la trace reste après la suppression de la fiche ou du compte |
| `updated_at` sans `DEFAULT now()` | les fiches jamais modifiées n'affichent pas une date inventée |
| 404 (et pas 403 ni la page de connexion) sur `/admin` pour un non-ADMIN | ne pas signaler que l'espace admin existe ; la vraie protection reste le 401/403 du back |

**Les failles OWASP traitées** (le détail ligne par ligne est dans `securite.md`)
| Faille (OWASP Top 10 2021) | Ce qui est fait |
|---|---|
| A01 Broken Access Control | `/api/admin/**` réservé à ADMIN, testé pour chaque route (401 visiteur, 403 USER) ; CSRF sur chaque écriture ; DTO d'écriture limités aux champs modifiables (mass assignment, CWE-915) ; rôle impossible à obtenir par l'API ; page 404 pour un non-ADMIN |
| A03 Injection | clés `$…` et `.` refusées dans `data` (injection NoSQL, CWE-943) ; clé refusée jamais recopiée dans le message d'erreur (CWE-917) ; chemins d'images limités à `/images/…webp` (XSS stockée) ; requêtes Spring Data et JPQL à paramètres |
| A04 Insecure Design | taille et profondeur de `data` limitées ; verrou optimiste (« lost update ») ; suppression en deux temps ; error boundary ; projection des seules clés pour le contrôle de cohérence |
| A05 Security Misconfiguration | erreur imprévue → 500 avec un message fixe, le détail seulement dans les logs |
| A08 Software and Data Integrity Failures | ordre des écritures, compensation, contrôle de cohérence entre les deux bases |
| A09 Security Logging and Monitoring Failures | journal `audit_events` ; refus sur `/api/admin/**` en `WARN` avec l'id et l'IP ; échecs de compensation en `ERROR` ; logs sans texte venu de l'extérieur (CWE-117) |
| RGPD | journal décrit dans la Privacy Policy ; DTO du journal sans id de compte (minimisation) ; purge après un an (limitation de la conservation) |

**Les pièges trouvés**
- **Une redirection qui révèle une page** : envoyer un visiteur de `/admin` vers `/login` disait qu'une page existait à cette adresse. `RequireAuth` vérifie maintenant le rôle avant la connexion.
- **Des erreurs sans leur champ** : avec des contraintes sur les `@PathVariable` **et** un `@Valid @RequestBody`, Spring lance une `HandlerMethodValidationException`, pas la `MethodArgumentNotValidException` habituelle.
- **MockMvc relance les exceptions non gérées** au lieu de répondre 500 : un gestionnaire général a été ajouté, et le vrai serveur se comporte maintenant comme les tests.
- **Les messages de Bean Validation sont traduits** selon la langue de la machine : les tests vérifient le champ, pas le texte.
- **Bean Validation interprète `{…}` et `${…}`** dans un message : une clé envoyée par l'utilisateur ne doit jamais y être recopiée.
- **Simuler une panne au bon moment** : une transaction annulée par le test (`setRollbackOnly`) pour un commit qui échoue après MongoDB, et un espion (`@MockitoSpyBean`) pour MongoDB en panne.
- **Un faux conflit** : après un enregistrement, le formulaire doit reprendre la nouvelle `version`, sinon le deuxième enregistrement est refusé (409).
- **Un lien vers une fiche supprimée** dans le journal : il faut regarder l'événement le plus récent de chaque fiche.
- **Une fiche sans document MongoDB n'est pas forcément une erreur** : 89 fiches du jeu d'essai sont dans ce cas. Le contrôle de cohérence les présente comme une information.
- **« Un an » n'est pas 365 jours** (années bissextiles), et une suppression dérivée du nom (`deleteBy…`) charge chaque ligne avant de la supprimer.

**Tests** : 228 tests back (169 avant l'étape 4) et 241 tests front (198 avant), lint propre.
| Type | Outils | Ce qu'ils vérifient |
|---|---|---|
| Unitaires back (21) | JUnit 5, Mockito, horloge fixe | `AdminEntryService` (12) : ordre des écritures, compensation, version, champs modifiés ; `AuditService` (5) : journal, purge (limite, 29 février, log) ; `ConsistencyService` (4) |
| Règles back (11) | JUnit 5 | `EntryDataValidator` : `$where`, `a.b`, profondeur, taille, images, nombres, clé jamais recopiée |
| Intégration et sécurité back (27) | MockMvc, vrais filtres de Spring Security, bases Docker | `AdminEntryIntegrationTest` (21) : 401, 403 USER, 403 sans CSRF, parcours complet, mass assignment, MongoDB en panne, transactions annulées, journal, purge, contrôle de cohérence ; `SecurityIntegrationTest` (+5) : scripts SQL exécutés sur la base, log des refus ; `DevDataSeederTest` (+1) |
| Front (43 de plus) | Vitest, React Testing Library, API simulée | règles des formulaires, corps exact envoyé avec CSRF, erreurs 400 et 409, suppression en deux temps, error boundary, journal, « Last updated », contrôle de cohérence, 404 pour un USER sans appel à l'API |

**J'ai vérifié que les tests importants servent à quelque chose** : chaque protection clé a été retirée une fois pour voir son test échouer, puis remise (log du refus 403, rôle dans `RequireAuth`, `return` du jeu d'essai, enregistrement de la compensation, error boundary, `Period.ofYears(1)`). Les tests d'intégration créent leur propre jeu et le suppriment ensuite.

## Étape 5 : intégration continue, Docker de production et mise en ligne (en cours)
Le plan est dans `plan-etape-5.md`. Priorité : un site fini et en ligne ; la qualité (SonarCloud, couverture) et la documentation du titre viennent après.

### 5a : bases de test séparées et ménage
**Le problème** : jusqu'ici, `./mvnw test` utilisait la même configuration que l'application, donc **ma base de développement**. Les tests d'intégration y créaient et supprimaient des comptes et des fiches. Un test interrompu au mauvais moment pouvait y laisser des données.

**Ce qui est fait**
- **Deux conteneurs de test** dans `docker-compose.yml`, `postgres-test` (port 5433) et `mongo-test` (port 27018), avec `profiles: ["test"]` : ils ne démarrent qu'avec `docker compose --profile test up -d`. `docker compose up -d` ne lance toujours que les bases de développement.
- **`tmpfs`** à la place d'un volume : les données sont en mémoire, la base est vide à chaque démarrage du conteneur. Une base de test n'a rien à garder, et elle est plus rapide.
- **`application-test.properties`** (dans `src/test/resources`, donc absent de l'application livrée) : adresse et identifiants des bases de test, lus dans les variables `TEST_*` du `.env`.
- **Profil `test` imposé par Maven** (`maven-surefire-plugin`, `spring.profiles.active=test`) : on ne peut plus lancer les tests sur la base de développement par oubli. Si les bases de test ne tournent pas, les tests échouent au lieu d'écrire ailleurs.
- **`POSTGRES_HOST` et `MONGO_HOST`** : l'adresse des bases n'est plus écrite en dur (`localhost`). En production, le back tournera dans Docker et joindra les bases par le nom de leur service. `localhost` reste la valeur par défaut, rien ne change en développement.
- **Avertissement Mockito « self-attaching » corrigé** : Mockito s'attachait tout seul à la JVM pendant les tests, ce que les JDK récents signalent et interdiront. Il est maintenant déclaré comme **agent Java** au démarrage des tests (`-javaagent:`), avec le chemin du jar fourni par `maven-dependency-plugin` (goal `properties`). `-Xshare:off` supprime un deuxième avertissement de la JVM, lié à l'agent. Aucune nouvelle dépendance : les deux plugins sont déjà gérés par le parent Spring Boot.
- `<argLine></argLine>` vide dans les propriétés Maven, repris par `@{argLine}` : JaCoCo (plus tard) pourra ajouter son propre agent sans écraser celui de Mockito.
- **Ménage** : `backend/AccountPage.jsx`, un fichier vide commité par erreur, est supprimé ; le tag `etape-2` est créé sur le commit « fin de l'étape 2 » (`5e967d8`), il manquait.

**Vérification** : sans les bases de test, les tests échouent vers `localhost:5433` (jamais vers la base de développement) ; avec elles, 228 tests au vert et aucun avertissement Mockito. La base de développement n'a pas bougé (3 comptes, 111 fiches, 8 événements d'audit avant et après).

### 5b : intégration continue et Dependabot
**Ce qui est gratuit pour un dépôt privé** (vérifié dans la documentation de GitHub) : GitHub Actions avec un crédit mensuel d'environ 2 000 minutes Linux (bloqué, pas facturé, quand il est épuisé et qu'aucun moyen de paiement n'est enregistré), Dependabot et le graphe des dépendances. Le secret scanning et la push protection sont **payants** pour un dépôt privé : ils sont remplacés par une vérification de l'historique Git avant la mise en ligne.

**GitHub Actions (`.github/workflows/ci.yml`)**, à chaque push et pull request, deux jobs en parallèle :
- **`backend`** : GitHub démarre deux **conteneurs de service** (`postgres:17` sur le port 5433, `mongo:8` sur 27018), attend que leur healthcheck soit vert, installe Java 21, génère une clé `JWT_SECRET` aléatoire et lance `./mvnw verify`. Les ports et les noms de variables sont ceux de `postgres-test` et `mongo-test` en local : le même `application-test.properties` sert partout. Les identifiants de ces bases sont écrits dans le workflow, car ce ne sont pas des secrets : les conteneurs n'existent que le temps du job et ne sont joignables que depuis la machine de la CI.
- **`frontend`** : `npm ci` (versions exactes de `package-lock.json`), lint, `npm audit`, tests, build.

**Choix de sécurité du workflow**
- `permissions: contents: read` : le jeton automatique de GitHub ne peut que lire le dépôt. Une action piégée ne pourrait ni pousser du code ni changer les réglages.
- Actions officielles de GitHub seulement (`checkout`, `setup-java`, `setup-node`), à version majeure fixée ; Dependabot les met à jour.
- `concurrency` : un nouveau push annule l'analyse en cours de la même branche (on économise le crédit) ; `timeout-minutes` : un job bloqué s'arrête au lieu de consommer des heures.
- Aucun secret : la clé JWT est générée au vol et disparaît avec la machine.

**`npm audit --omit=dev --audit-level=high`** : le job échoue si une dépendance **envoyée au navigateur** (React, React Router) a une faille grave connue. Les outils de développement (Vite, ESLint, sharp) ne sont pas livrés aux visiteurs : leurs alertes arrivent par Dependabot sans bloquer la CI.

**Dependabot (`.github/dependabot.yml`)** : Maven, npm et les actions GitHub, **une fois par mois**, mises à jour mineures et correctives **regroupées** en une pull request par écosystème ; les versions majeures arrivent seules, parce qu'elles peuvent casser du code. Les mises à jour de **sécurité**, elles, arrivent dès qu'une faille est publiée (réglage du dépôt). Chaque pull request passe par la CI avant d'être fusionnée.

**`README.md`** : présentation, stack, lancement en local, tests, et le **badge** de la CI.

**Vérification** : premier push au vert (228 tests back, front vert), badge « CI passing ». Une branche avec un test qui échoue exprès rend la CI rouge (front en échec, back vert). Dependabot activé ; aucun moyen de paiement enregistré, donc la CI s'arrête au lieu de coûter si le crédit est épuisé. Constaté : la protection des branches n'existe pas pour un dépôt privé sur un compte gratuit. La règle « ne fusionner qu'avec la CI verte » est donc une règle personnelle.

**Les deux premières pull requests de Dependabot** : des mises à jour de versions (pas de sécurité) d'outils qui ne partent pas en production. Côté npm : `@types/react`, ESLint, Vite et Vitest, en versions mineures ou correctives. Côté Maven : Maven lui-même (3.9.16 → 3.10.2), utilisé seulement pour construire le `.jar`. Cette dernière réécrivait aussi `mvnw.cmd` avec des fins de ligne Windows : d'où le `.gitattributes` de la 5d.

### 5d : Docker de production, HTTPS et en-têtes
**Architecture** : 4 conteneurs. Seul **Caddy** publie des ports (80 et 443). Il sert les fichiers du front, transmet `/api/*` au back et gère le HTTPS. Le back et les deux bases ne sont joignables que sur le réseau Docker interne.

**Back : `Dockerfile` en deux étapes**
- Étape 1 : le JDK et Maven compilent le `.jar`. Le `pom.xml` est copié avant le code : tant qu'il ne change pas, Docker réutilise les dépendances déjà téléchargées.
- Étape 2 : un **JRE Alpine** et le `.jar` seulement. Le JDK, Maven et le code source ne sont pas dans l'image livrée.
- **Utilisateur sans droits** (`app`, vérifié : `uid=100`) : une faille dans l'application ne donnerait pas les droits root dans le conteneur.
- `-XX:MaxRAMPercentage=75` : la JVM suit la mémoire donnée au conteneur (`mem_limit: 1g`).

**Front : `Dockerfile` en deux étapes**, Node construit le site, puis l'image **Caddy** le sert. Node n'est pas dans l'image finale : en production, le front n'est qu'un ensemble de fichiers.

**`Caddyfile`**
- **HTTPS automatique** : certificat Let's Encrypt demandé et renouvelé par Caddy, HTTP redirigé vers HTTPS, `www` redirigé vers le domaine nu.
- **En-têtes de sécurité** sur toutes les réponses, avec `defer` : ils remplacent ceux envoyés par Spring Security, donc chacun n'apparaît qu'une fois.
  - **HSTS** réglable par variable : 300 secondes au début, un an quand tout marche. Une erreur avec une longue durée bloquerait le site pour les visiteurs.
  - **CSP** stricte (`'self'` partout) : possible parce que le site n'a aucun script ni style écrit dans la page, ni CDN, ni Google Fonts. React modifie les styles par JavaScript (`element.style`), ce que la CSP autorise.
  - `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, et retrait de l'en-tête `Server`.
- **Compression** zstd / gzip ; **cache** d'un an pour `assets/` (le nom des fichiers change à chaque build), d'un jour pour les images et la police, revérification à chaque visite pour les pages.
- **512 Ko au plus** pour un corps envoyé à `/api` (limite connue de la 4b) : refusé avec un 413 avant d'atteindre Java.
- Seul `/api/*` est transmis au back : `/actuator/health` n'est pas joignable depuis Internet.

**`docker-compose.prod.yml`**
- **Projet `gamebase-prod`** : sur mon PC, ses volumes et ses conteneurs sont séparés de ceux du développement.
- **Aucun port publié pour les bases et le back.** Docker ouvre un port publié *avant* le pare-feu du serveur (`ufw`) : un `ports:` sur une base l'ouvrirait sur Internet.
- **Healthchecks** (`pg_isready`, `ping` MongoDB, `/actuator/health`) et `depends_on: condition: service_healthy` : le back attend les bases, Caddy attend le back.
- `restart: unless-stopped`, volumes nommés (dont les certificats de Caddy : Let's Encrypt limite le nombre de demandes), limite de mémoire du back, cache de MongoDB limité à 0,5 Go (sinon il prendrait la moitié de la mémoire du serveur).
- `${NOM:?message}` : si une variable manque dans `.env.prod`, Docker refuse de démarrer au lieu de lancer le site avec un mot de passe vide.
- **Logs** : pilote `journald` sur le serveur (suppression par date, réglée à la 5f), `json-file` sur mon PC (Docker Desktop n'a pas journald).
- **Sous-réseau fixé** (`172.30.0.0/24`) : sert à désigner le proxy de confiance.

**Comptes des bases à moindre privilège** (`deploy/initdb/`, lancés une seule fois, au premier démarrage, quand le volume est vide)
- PostgreSQL : le back utilise `APP_DB_USER`, propriétaire de la base gamebase seulement (Flyway peut créer les tables), sans être super-utilisateur ; le droit de connexion de tous les comptes à cette base est retiré. Le super-utilisateur ne sert qu'à l'administration à la main.
- MongoDB : `MONGO_APP_USER`, enregistré dans la base gamebase, avec le seul rôle `readWrite` sur cette base. Le back s'y authentifie grâce à la nouvelle variable `MONGO_AUTH_DB` (`admin` par défaut, donc rien ne change en développement).
- Une injection dans l'application ne donnerait donc ni les autres bases, ni la gestion des comptes, ni l'administration du serveur.

**Vraie adresse IP (noté à l'étape 3)** : profil `prod`, `server.forward-headers-strategy=native` et `server.tomcat.remoteip.internal-proxies` réglé sur le sous-réseau Docker. Tomcat lit `X-Forwarded-For` (écrit par Caddy) **seulement** si la requête vient de ce réseau ; `getRemoteAddr()` renvoie alors la vraie IP, et le code Java ne change pas. La valeur `framework` a été écartée : elle croit l'en-tête quelle que soit la provenance.

**Actuator** (`spring-boot-starter-actuator`, validé) : seul `/actuator/health` est publié, autorisé sans connexion, et sa réponse se limite à `{"status":"UP"}`. Les autres points (`env`, `beans`…) ne sont pas exposés.

**Tests** : 235 tests back (228 avant).
- `TrustedProxyIntegrationTest` et `UntrustedProxyIntegrationTest` : un **vrai Tomcat** sur un port libre et de vraies requêtes HTTP (`HttpClient` du JDK, aucune dépendance), car MockMvc ne passe pas par Tomcat, qui lit l'en-tête. Depuis un proxy de confiance : le visiteur `203.0.113.10` est bloqué après 20 échecs, mais pas `203.0.113.11`. Depuis une adresse qui n'est pas de confiance : 20 adresses inventées ne contournent pas la limite.
- `SecurityIntegrationTest` (+4) : cookie de connexion `Secure`, `HttpOnly`, `SameSite=Strict` hors profil `dev` ; cookie CSRF `Secure` ; `/actuator/health` répond `UP` sans détails ; `/actuator/env` et `/actuator/beans` refusés.
- **Ce que le test a appris** : MockMvc n'écrit pas l'attribut `SameSite` du cookie CSRF, alors que Tomcat le fait (vérifié avec `curl`). Ce point est donc testé sur le vrai serveur.

**CI** : nouveau job `docker`, lancé sur `main` et les pull requests seulement (il prend quelques minutes du crédit mensuel), et seulement si les tests sont verts. Il construit les deux images, vérifie que le back ne tourne pas en root, et valide `docker-compose.prod.yml` et le `Caddyfile`. Dependabot surveille aussi les images des `Dockerfile`.

**`.gitattributes`** : fins de ligne fixées par type de fichier. Les scripts lancés par Linux (`.sh`, `mvnw`) restent en LF, sinon le système lit `/bin/sh\r` et refuse de les lancer ; les `.cmd` restent en CRLF.

**Précision sur les healthchecks** : un conteneur dont le healthcheck échoue est marqué « unhealthy », mais Docker Compose ne le redémarre pas pour autant. `restart: unless-stopped` n'agit que si le processus s'arrête. Le healthcheck sert à l'ordre de démarrage et à l'état affiché par `docker compose ps`.

**Vérification** (pile de production lancée sur mon PC, `https://localhost`) : bases et back `healthy`, seul Caddy publie des ports ; compte, connexion et cookies `Secure` / `HttpOnly` / `Strict` sans erreur CSP ; en-têtes présents sans `Server` ni doublon ; redirection 308 ; Actuator inaccessible de l'extérieur ; 413 au-delà de 512 Ko ; back en `uid=100(app)` ; `gamebase_app` sans droits de super-utilisateur ; vingt 401 puis 429, avec la vraie IP dans les logs. Le job `docker` de la CI est vert.
- **Ce que j'ai appris** : dans MongoDB, `listDatabases` ne renvoie pas d'erreur à un compte limité, il ne liste que les bases sur lesquelles le compte a des droits (ici seulement gamebase). La preuve du moindre privilège est donc cette liste réduite, et le refus (`not authorized`) de lire `admin.system.users`.

### 5e : données de départ et sauvegardes
**Profil `seed`** : le back de production ne charge jamais de données au démarrage. Les données de départ sont chargées **une fois, à la main** : `docker compose … run --rm -e SPRING_PROFILES_ACTIVE=prod,seed backend`.
- `DevDataSeeder` passe en `@Profile({"dev", "seed"})` : on réutilise le chargeur existant, déjà testé, qui fait des « upsert » et respecte les fiches modifiées par l'admin. Les fichiers JSON ne contiennent aucun compte.
- `application-seed.properties` : `spring.main.web-application-type=none`, l'application démarre **sans serveur web**.
- `GamebaseApplication.main` : en profil `seed`, l'application s'arrête après le chargement (`SpringApplication.exit`, puis `System.exit` avec son code). Sans ça, les tâches planifiées (`@EnableScheduling`) la garderaient allumée et la commande ne rendrait jamais la main. L'arrêt est dans `main`, que les tests n'appellent pas : un test du profil ne coupe pas la JVM des tests.
- Écartés : copier mes bases locales (elles contiennent mes comptes de test, mes favoris et mon journal) ; une migration Flyway avec des `INSERT` (elle mélangerait structure et contenu, et ne remplit pas MongoDB).

**Un vrai problème trouvé par le test** : sans serveur web, Spring Security ne peut pas créer sa chaîne de filtres (pas de `HttpSecurity`), et le démarrage échouait. Il aurait échoué de la même façon sur le serveur, le jour de la mise en ligne. Correction : `@ConditionalOnWebApplication` sur la méthode `securityFilterChain` seulement, car la même classe fournit le `PasswordEncoder`, dont `AuthService` a besoin dans tous les cas.

**Piège des profils dans les tests** : `@ActiveProfiles` **remplace** le profil `test` imposé par Maven au lieu de s'y ajouter. Avec `@ActiveProfiles("seed")` seul, les réglages des bases de test n'auraient plus été lus. Les deux tests déclarent donc `{"test", "seed"}` et `{"test", "prod"}`.

**Sauvegardes (`deploy/backup.sh`)**
- `pg_dump --format=custom` et `mongodump --archive --gzip`, lancés **dans** les conteneurs (`docker compose exec -T`) : rien à installer sur le serveur, aucun port de base à ouvrir, et les mots de passe restent dans les conteneurs.
- Écriture dans un fichier `.part`, renommé seulement à la fin, et fichier vide refusé (`test -s`) : une sauvegarde interrompue ne peut pas passer pour complète.
- `umask 077` : fichiers lisibles par le seul propriétaire, car ils contiennent des données personnelles.
- Rotation : suppression des sauvegardes de plus de 14 jours, la durée annoncée dans la Privacy Policy.
- `set -euo pipefail` et `trap … ERR` : arrêt à la première erreur, avec une ligne `ECHEC` dans le journal.
- Noms de fichiers sans `:` (interdit sous Windows, où la copie est rangée), heure en UTC.

**Restauration (`deploy/restore.sh`)**
- Confirmation obligatoire (taper `RESTAURER`) : c'est une action qui écrase les données.
- Arrêt de Caddy et du back pendant la restauration : aucune écriture ne peut se mélanger aux données restaurées.
- PostgreSQL restauré en **une seule transaction** (`--single-transaction --exit-on-error`) : tout ou rien.
- Redémarrage avec `--wait` : le script ne rend la main que lorsque le back est `healthy`, c'est-à-dire connecté aux deux bases.

**Copie sur mon PC** (règles dans `deploiement.md`) : disque chiffré par BitLocker, dossier de mon profil Windows (`~/Sauvegardes-gamebase`, pas à la racine d'un disque), jamais dans un dossier synchronisé avec un cloud, 14 jours au plus comptés depuis la date de la sauvegarde (`scp -p` garde cette date).

**Privacy Policy** : les sauvegardes (14 jours au plus) sont annoncées. La phrase « supprimées immédiatement et définitivement » est devenue « supprimées immédiatement de la base du site », car une copie peut rester dans une sauvegarde. Les logs sont annoncés à « 6 months at most » (garanti par journald, réglé à la 5f). Un test front vérifie les deux durées.

**Vérification** (pile de production sur mon PC) : chargement de 110 fiches avec le code de sortie 0, relance sans doublon ni changement d'id ; sauvegarde ; volumes supprimés puis restauration (annulée par « non », réussie par « RESTAURER ») : mêmes nombres avant et après (1 compte, 110 fiches, 1 favori, 21 documents MongoDB), connexion, favori, détail des fiches et 0 orphelin. Le test est noté dans `deploiement.md`.

**Tests** : 237 tests back (235 avant) : `SeedProfileTest` (le chargeur existe, l'application n'est pas une application web, les données sont en base) et `ProdProfileTest` (le profil `prod` seul ne crée pas le chargeur). 1 test front de plus (durées de la Privacy Policy).

### 5f : mise en ligne reportée

#### Le besoin
Gamebase tourne en production avec 4 conteneurs : Caddy (front et HTTPS), le back Spring Boot, PostgreSQL et MongoDB. Les images sont construites sur le serveur au moment du déploiement (Maven et Vite). Il faut donc un serveur virtuel (VPS) dont je suis administrateur, et non un hébergement mutualisé.

#### Les critères de choix
| Critère | Valeur retenue | Pourquoi |
|---|---|---|
| Mémoire vive | 4 Go | back limité à 1 Go, cache MongoDB à 0,5 Go, PostgreSQL, Caddy, et les builds Maven et Node au déploiement |
| Processeur, disque | 2 vCPU, 40 Go SSD/NVMe | builds raisonnables ; système, images Docker, bases, 14 jours de sauvegardes, 1 Go de logs |
| Localisation | datacenter dans l'Union européenne, société européenne | RGPD : données dans l'UE, annoncé dans la Privacy Policy ; pas de loi américaine d'accès aux données (CLOUD Act) |
| Système | Debian 13 (ou Ubuntu LTS) | stable, mises à jour de sécurité pendant des années, supporté par Docker |
| Réseau | IPv4 publique incluse | beaucoup de visiteurs n'ont que l'IPv4, et GitHub n'est pas joignable en IPv6 (clonage du dépôt) |
| Exploitation | console de secours, clé SSH à l'installation, sans engagement | reprendre la main si SSH est cassé ; aucun mot de passe de connexion ; pouvoir changer d'hébergeur |

Choix : **OVHcloud VPS-1** (2 vCores, 4 Go, 40 Go NVMe), Debian 13, datacenter en France. Le domaine `gamebase.me` est déjà chez OVHcloud.

#### La pénurie de mémoire vive de 2026
En 2026, la forte demande mondiale des centres de données a fait exploser le prix de la mémoire vive (DRAM) et du stockage. Les hébergeurs ont augmenté leurs prix, et certaines offres d'entrée de gamme sont devenues indisponibles.
- **OVHcloud** a annoncé en février 2026 de nouveaux prix pour son Public Cloud, ses serveurs dédiés et ses VPS, applicables au 1er avril 2026 ([OVHcloud, *Pricing Evolution of Public Cloud, Bare Metal and VPS*](https://us.ovhcloud.com/resources/blog/pricing-evolution-of-public-cloud-bare-metal-and-vps-at-ovhcloud/)). Sa nouvelle gamme de VPS (2027) a un VPS 1 qui remplace une ancienne entrée de gamme à 6,50 € ([blog OVHcloud, gamme VPS 2027](https://blog.ovhcloud.com/?p=32343)). En août 2026, son PDG a annoncé des hausses allant jusqu'à 87 % sur la location de serveurs, avec un coût de la mémoire multiplié par 6 en un an ([The Register](https://theregister.com/off-prem/2026/08/11/ovh-cloud-warns-of-87-price-hikes-to-help-it-cover-rampocalypse-costs/5285867), [Techzine](https://www.techzine.eu/news/infrastructure/143525/ovhcloud-warns-price-hikes-of-up-to-87-due-to-memory-shortage/), [InfoQ](https://infoq.com/news/2026/08/ovhcloud-memory-price-rise)). Des clients signalent sur le forum d'OVHcloud des VPS « temporairement indisponibles » à la commande ([forum OVHcloud](https://community.ovhcloud.com/t/configurateur-vps-vps-temporairement-indisponibles/53492)).
- **Hetzner** a augmenté ses prix de 25 à 37 % environ sur ses serveurs cloud au 1er avril 2026 ([communiqué Hetzner](https://www.hetzner.com/pressroom/statement-price-adjustment), [Tom's Hardware](https://www.tomshardware.com/tech-industry/hetzner-to-raise-prices-by-up-to-37-percent-from-april-1)), puis de nouveau au 15 juin 2026 pour les nouvelles commandes, avec en moyenne environ 99 % de plus en Allemagne ([heise](https://heise.de/-11333037)). Son offre la moins chère avec 4 Go, le CX23, n'est plus disponible ([Vincent Schmalbach](https://www.vincentschmalbach.com/hetzner-cheap-cloud-unavailable-price-increases/)).
- **Scaleway** a aussi revu ses prix au 1er juin 2026 : le DEV1-M passe de 0,0198 € à 0,0202 € de l'heure ([Scaleway, *A transparent update on Scaleway pricing*](https://www.scaleway.com/en/blog/a-transparent-update-on-scaleway-pricing/)).
- Les analystes ne prévoient pas de retour à la normale avant 2027 ou 2028 ([The Register, janvier 2026](https://www.theregister.com/2026/01/14/dram_infrastructure_costs/), [webhosting.today](https://webhosting.today/2026/05/12/the-cheap-vps-era-is-over-ai-hardware-demand-repriced-the-market/)).

**Ce que j'ai constaté le 30/11/2026** : les VPS-1 et VPS-2 d'OVHcloud ne peuvent plus être commandés en Europe, et les autres offres disponibles coûtent trois à quatre fois plus cher.
- **Preuve** : capture d'écran du configurateur de commande d'OVHcloud, prise le 30/11/2026, `docs/preuves/vps-non-disponible.png`. Pour le VPS-1 de la gamme 2027 (2 vCore, 4 Go de RAM, 40 Go SSD NVMe, Debian 13 choisie), l'onglet **Europe** affiche « Aucune localisation disponible pour le moment ». La seule localisation proposée est Singapour, à 45,72 € HT par mois avec un engagement de 12 mois : environ dix fois le prix de catalogue, et des données hors de l'Union européenne.

#### Comparatif des trois hébergeurs étudiés
| | OVHcloud VPS-1 | Hetzner CX23 / CPX22 | Scaleway DEV1-M |
|---|---|---|---|
| Société, pays | OVH SAS, France | Hetzner Online GmbH, Allemagne | Scaleway SAS, France |
| Datacenter possible | France | Allemagne, Finlande | Paris |
| Ressources | 2 vCores, 4 Go, 40 Go NVMe | CX23 : 2 vCPU, 4 Go, 40 Go ; CPX22 : 2 vCPU, 4 Go, 80 Go | 3 vCPU, 4 Go, disque à ajouter |
| Prix par mois | à partir de **3,81 € HT** (4,57 € TTC) ([OVHcloud](https://www.ovhcloud.com/fr/vps/vps-2gb/)) | CX23 : indisponible ; CPX22 : **19,99 €** ([Vincent Schmalbach](https://www.vincentschmalbach.com/hetzner-cheap-cloud-unavailable-price-increases/)) | environ **14,74 €**, sans le disque ni l'IPv4 ([Scaleway](https://www.scaleway.com/en/pricing/virtual-instances-pricing/)) |
| Disponibilité (30/11/2026) | **aucune localisation en Europe** (preuve : `docs/preuves/vps-non-disponible.png`) | CX23 **indisponible** ; CPX22 disponible | disponible |
| Avantages | de loin le moins cher ; domaine et email déjà chez OVHcloud ; données en France | réputé fiable, bonne documentation | données à Paris ; 3 vCPU ; facturation à l'heure |
| Inconvénients | pas de stock en Europe | données hors de France ; l'offre disponible coûte environ cinq fois le VPS-1 | environ quatre fois le prix du VPS-1, plus le disque et l'IPv4 |

Les prix changent souvent : ils sont à revérifier sur les sites officiels le jour de la commande.

#### Décision
Mon examen est le **14 décembre 2026**. Je ne mets pas le site en ligne avant, **sauf si le VPS-1 revient en stock**. Payer trois à quatre fois plus cher pour une mise en ligne de quelques jours avant l'examen n'est pas justifié : tout ce qui concerne la production est déjà prêt et testé sur la pile de production locale.
- **Plan B** : Scaleway DEV1-M (Paris), disponible, environ quatre fois le prix du VPS-1 (sans compter le disque et l'IPv4). La procédure de `deploiement.md` s'applique avec les différences décrites dans son annexe.

#### Ce qui est prêt
| Élément | État |
|---|---|
| Intégration continue (5a, 5b) : bases de test séparées, GitHub Actions (tests, lint, `npm audit`, build, images Docker), Dependabot | **en service** sur GitHub |
| Images de production, Caddy, HTTPS, en-têtes de sécurité, CSP, limite de 512 Ko, proxy de confiance, comptes des bases à moindre privilège, Actuator (5d) | **testé en local** (`https://localhost`) |
| Données de départ (profil `seed`), sauvegarde, restauration après suppression des volumes (5e) | **testé en local** |
| `deploy/deploy.sh` | testé dans ses cas d'erreur dans un conteneur Debian 13 (voir ci-dessous) ; le déploiement réel reste à faire |
| `docs/deploiement.md` : commande du VPS, utilisateur `deploy`, SSH par clé seulement, `ufw`, mises à jour automatiques, Docker, journald (170 jours), clé de déploiement GitHub en lecture seule, vérification de l'historique Git, `.env.prod`, zone DNS OVH, premier déploiement, données de départ, compte admin, `cron` des sauvegardes, vérifications, entretien | **écrit, pas encore exécuté** (avertissement en haut du document) |
| Clé SSH du PC (`~/.ssh/gamebase_ed25519`), adresse `contact@gamebase.me` | prêtes |
| `legalInfo.js` (hébergeur) | à remplir quand l'hébergeur sera loué |

#### `deploy/deploy.sh`
- On déploie toujours un **tag Git** (`v1.0.0`), jamais « l'état actuel de `main` » : on sait exactement quelle version tourne, et on peut revenir à la précédente.
- Avant de toucher à quoi que ce soit, il **refuse** de continuer dans ces cas :
  - aucun tag donné, ou un tag inconnu ;
  - lancé en root ;
  - `.env.prod` absent ou lisible par d'autres (droits autres que `600`) ;
  - fichiers modifiés à la main sur le serveur (une correction faite là serait perdue au déploiement suivant, sans que personne le sache).
- Il **sauvegarde** les bases avant le déploiement (sauf au tout premier), construit les images avec les dernières versions des images de base (correctifs de sécurité), met à jour `postgres:17` et `mongo:8` dans leur version majeure, redémarre et attend les healthchecks (`--wait`).
- Chaque déploiement est écrit dans `~/deploy.log`. En cas d'échec, une ligne `ECHEC` et la commande de retour arrière sont affichées.
- **Tout le script est dans une fonction `main`**, appelée à la dernière ligne. Bash lit ainsi tout le fichier avant de l'exécuter. Sinon, le `git checkout` du tag remplacerait le script pendant son exécution, et bash continuerait à lire la nouvelle version au milieu.

**Testé sans serveur** : syntaxe (`bash -n`), puis 6 cas dans un conteneur Debian 13, sur une copie jetable du dépôt : sans tag, `.env.prod` en `644`, fichier modifié, tag inconnu, lancement en root (refus à chaque fois), puis tag connu mais Docker absent (échec volontaire à l'étape 2). Les tests ont trouvé deux défauts, corrigés :
- un `trap … ERR` affichait le message d'échec **trois fois** (une fois par niveau de fonction) : remplacé par un `trap … EXIT`, exécuté une seule fois à la sortie du script ;
- ce `trap EXIT` lisait des variables `local` de `main`, qui n'existent plus quand il s'exécute (avec `set -u`, le trap échouait sans rien écrire) : ces variables sont devenues globales.

Résultat final : un seul message, une seule ligne `ECHEC` dans le journal, et le code d'erreur d'origine conservé. Le chemin complet (avec Docker et un vrai serveur) n'a pas pu être testé.

#### Gel du code et documentation de fin de projet (30/11/2026)
Le dossier de projet est à rendre le 11 décembre, l'examen a lieu le 14. Le code est **gelé** : plus de nouvelle fonctionnalité, seulement des corrections indispensables. La version figée porte le tag `v1.0.0`.
- `docs/plan-de-tests.md` : le plan de tests de tout le projet. 118 tests unitaires, 46 tests d'intégration et 73 tests de bout en bout et de sécurité côté back (237), 242 tests côté front, recette manuelle, procédure et résultats.
- `docs/dossier/sources.md` : pour chaque partie du dossier, les fichiers qui contiennent la matière, les extraits de code à montrer (avec leurs lignes), et le jeu d'essai proposé (création d'une fiche par l'admin).

#### Démonstration possible pour l'examen
La pile de production complète tourne sur mon PC, à l'identique de ce qui tournerait sur le serveur. Seuls changent l'adresse (`localhost`) et le certificat (local, au lieu de Let's Encrypt) :
```bash
alias dcp='docker compose -f docker-compose.prod.yml --env-file .env.prod'
dcp up -d --build --wait
dcp run --rm -e SPRING_PROFILES_ACTIVE=prod,seed backend
```
puis `https://localhost`. On peut y montrer :
- HTTPS et les en-têtes de sécurité (`curl -skI https://localhost/`) ;
- la séparation des réseaux (`dcp ps` : seul Caddy publie des ports) ;
- les comptes des bases à moindre privilège ;
- une sauvegarde, puis une restauration après la suppression des volumes ;
- la CI et Dependabot sur GitHub.

## Accessibilité

Section commune à toutes les étapes, complétée à chaque page. Les références sont les critères **WCAG 2.2** (norme internationale) et leur équivalent dans le **RGAA 4.1**, le référentiel français qui s'appuie sur les WCAG.

### Focus visible
**Ce qui est fait**
- **Liens et boutons** : aucun style ne retire le contour de focus du navigateur (`outline`). Quand on se déplace avec la touche Tab, l'élément actif reste entouré.
- **Champ de recherche** : la maquette le dessine sans contour, donc le contour natif est retiré sur le champ (`outline: none`). En échange, le cadre qui entoure la loupe et le champ s'éclaircit quand le champ a le focus (`.search-box:focus-within`). `:focus-within` s'applique au cadre dès qu'un élément à l'intérieur a le focus : c'est le cadre entier qui s'allume, pas seulement le texte.

**Pourquoi**
- Une personne qui navigue **au clavier** (handicap moteur, lecteur d'écran avec une vue partielle, ou simple habitude) n'a pas de pointeur de souris : le focus est le seul moyen de savoir où elle se trouve. Sans lui, chaque appui sur Tab déplace la sélection sans que rien ne bouge à l'écran, et la page devient inutilisable.
- C'est une exigence explicite : **WCAG 2.4.7 Focus Visible** (niveau AA) et **RGAA critère 10.7** (« pour chaque élément recevant le focus, la prise de focus est-elle visible ? »).
- Retirer le contour sans le remplacer est une erreur fréquente, faite pour suivre une maquette. La règle suivie ici : **on peut changer l'apparence du focus, jamais le supprimer.**

**Contraste du focus (corrigé)** : au départ, le cadre passait de `#2C2E36` à `#3A3C46`, la couleur de survol des cartes. Le changement était visible, mais son contraste avec le fond (`#0C0D10`) n'était que d'environ 1,8:1, alors que les WCAG demandent au moins 3:1 pour un élément graphique comme un indicateur de focus (critère 1.4.11 Non-text Contrast). Le cadre passe maintenant à `#8C8C96` (`--color-text-faint`, déjà utilisé pour les textes discrets), soit environ 5,8:1. Aucune nouvelle couleur n'a été ajoutée à la palette.

Le contraste se calcule à partir de la luminance relative des deux couleurs : `(L1 + 0,05) / (L2 + 0,05)`, où L1 est la couleur la plus claire. 1:1 veut dire aucune différence, 21:1 est le maximum (blanc sur noir).

**Slider des raffinements (`AnchorSlider`)** : comme dans la maquette, le vrai contrôle est un `<input type="range">` invisible posé sur le dessin. Il se manipule donc au clavier (flèches) sans code en plus, mais son focus natif est invisible lui aussi. Le point choisi reçoit alors un anneau clair (`outline` `#ECEAE4`, contraste d'environ 15:1 sur le fond du bloc) quand le slider a le focus au clavier. `:focus-visible` ne l'affiche pas après un clic à la souris, où il serait inutile. Le slider annonce aussi « R3 » aux lecteurs d'écran (`aria-valuetext`), au lieu de la valeur technique « 2 ».

### Onglets au clavier (fiche personnage)
**Ce qui est fait**
- Les rôles ARIA `tablist`, `tab` et `tabpanel` : un lecteur d'écran annonce « onglet Build, 3 sur 4, sélectionné » au lieu d'une simple suite de boutons. `aria-selected` indique l'onglet choisi, `aria-controls` relie l'onglet à son contenu, et `aria-labelledby` donne au contenu le nom de son onglet.
- La navigation recommandée par le modèle ARIA des onglets (WAI-ARIA Authoring Practices) : seul l'onglet choisi est dans l'ordre de la touche Tab (`tabIndex` 0, les autres -1, technique appelée *roving tabindex*). Les flèches gauche et droite passent à l'onglet voisin, le choisissent et y mettent le focus. Après le dernier, on revient au premier.

**Pourquoi**
- Sans `tabIndex` -1, une personne au clavier doit traverser les quatre onglets avant d'atteindre le contenu. Avec un seul arrêt, Tab sort de la barre en une fois, et les flèches servent à choisir. C'est le comportement attendu par les utilisateurs de lecteurs d'écran, qui connaissent ce modèle.
- Critères : **WCAG 2.1.1 Clavier** et **4.1.2 Nom, rôle, valeur**, **RGAA 7.1 et 7.3** (composants accessibles et utilisables au clavier).

### Autres mesures déjà en place
| Mesure | Critère |
|---|---|
| Lien actif de la navigation marqué par `aria-current="page"` (même information pour le CSS et les lecteurs d'écran) | WCAG 1.3.1 |
| Libellé du champ de recherche lu par les lecteurs d'écran (texte masqué visuellement) | WCAG 3.3.2 / 4.1.2, RGAA 11.1 |
| Bouton de filtre choisi indiqué par `aria-pressed` | WCAG 4.1.2, RGAA 7.1 |
| Boutons de filtre à icône nommés par `aria-label` (« Ignis »), image en `alt=""` pour ne pas lire le nom deux fois | WCAG 1.1.1 / 4.1.2, RGAA 1.2 / 11.9 |
| Nombre de résultats annoncé quand il change (`aria-live="polite"`) | WCAG 4.1.3, RGAA 7.5 |
| Pièces d'un artefact : nom en titre `h3` sous le `h2` « Pieces », stats en liste `<dl>` (nom / valeur) | WCAG 1.3.1, RGAA 9.1 |
| Personnage : compétences et psyches en titres `h3`, multiplicateurs en liste `<ul>`, stats par niveau en `<dl>` ; le carré « ATK » est caché aux lecteurs d'écran (`aria-hidden`), le type étant écrit en entier à côté | WCAG 1.3.1, RGAA 9.1 / 9.3 |
| Lien « All games 02 » : une espace entre le texte et le nombre, sinon un lecteur d'écran lisait « All games02 » | WCAG 2.5.3 / 4.1.2, RGAA 6.1 |
| Accueil : titres `h3` dans les cases et les blocs sous les `h2` des sections ; avantages du compte en liste `<ul>`, leurs carrés orange dessinés en CSS (`::before`), donc non lus | WCAG 1.3.1, RGAA 9.1 / 9.3 |
| Carte d'un jeu à venir : un bloc, pas un lien vers une page qui n'existe pas | WCAG 2.4.4, RGAA 6.1 |
| Artwork du personnage : image de contenu avec un texte alternatif (« Cinderella full splash art »), alors que l'image de l'en-tête, décorative, a `alt=""` | WCAG 1.1.1, RGAA 1.2 / 1.3 |
| Tier list : chaque tier est un titre `h2` nommé « SSS tier » (`aria-label`), et ses cartes forment une liste `<ul>`. Un lecteur d'écran passe d'un tier à l'autre et annonce le nombre de personnages. Dans « How we rank », la case de la lettre est cachée (`aria-hidden`) et le titre `h3` se lit « SSS tier: Top of the meta ». | WCAG 1.3.1 / 2.4.6, RGAA 9.1 / 9.3 |
| Tier list : le filtre « Highlight » pâlit les cartes sans les retirer, et le bouton choisi est indiqué par `aria-pressed`. La date est dans une balise `<time dateTime>` | WCAG 4.1.2, RGAA 7.1 |
| Login : chaque champ a un vrai `<label for>` (cliquer dessus met le focus dans le champ, un lecteur d'écran le lit en entrant dans le champ) ; l'exemple écrit dans le champ (`placeholder`) ne remplace jamais le libellé | WCAG 1.3.1 / 3.3.2, RGAA 11.1 / 11.2 |
| Login : `autocomplete` sur chaque champ (`email`, `username`, `current-password`, `new-password`) : le navigateur et les gestionnaires de mots de passe remplissent le bon champ, moins de saisie pour tout le monde | WCAG 1.3.5, RGAA 11.13 |
| Login : focus des champs dessiné par la bordure orange de la maquette à la place du contour natif (contraste d'environ 6,8:1 sur le fond, au-dessus des 3:1 demandés) | WCAG 2.4.7 / 1.4.11, RGAA 10.7 |
| Login : bouton Discord en `disabled`, annoncé comme indisponible, au lieu d'un bouton qui ne fait rien | WCAG 4.1.2, RGAA 7.1 |
