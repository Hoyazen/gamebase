# Modèle conceptuel de données (Merise) : dictionnaire pour Looping

Éléments pour dessiner le MCD et le MLD dans Looping, établis d'après les migrations Flyway **V1 à V11** (`backend/src/main/resources/db/migration/`), version figée `v1.0.0`.

**Conventions de ce document**
- Les **entités** ont un nom français en majuscules ; la table PostgreSQL correspondante est indiquée entre parenthèses.
- Les **attributs** gardent le nom de la colonne (anglais, `snake_case`) : on retrouve ainsi chaque attribut dans le script SQL sans table de correspondance.
- Les **associations** sont nommées par un verbe à l'infinitif.
- Cardinalités : `(min, max)` lues depuis l'entité vers l'association. « 0,n » côté JEU dans *POSSÉDER* se lit : « un jeu possède au minimum 0 et au maximum n catégories ».
- L'identifiant est **souligné** dans Looping. Ici il est noté 🔑.

---

## 1. Les entités

Base relationnelle : **10 tables**. Deux d'entre elles (`favorites`, `tier_list_items`) ne sont pas des entités mais des **associations porteuses de données** (partie 3). Il reste donc **8 entités**.

### JEU (`games`)
Un jeu couvert par le site (Silver Palace, Genshin Impact annoncé).

| Attribut | Type SQL | Obligatoire | Remarque |
|---|---|---|---|
| 🔑 `id` | BIGINT | oui | identifiant |
| `slug` | VARCHAR(100) | oui | **unique** ; utilisé dans l'URL (`/silver-palace`) |
| `name` | VARCHAR(100) | oui | |
| `description` | VARCHAR(500) | non | texte de la page du jeu (V2) |
| `logo` | VARCHAR(255) | non | chemin de l'image, jamais l'image elle-même |
| `banner` | VARCHAR(255) | non | chemin de l'image |
| `notice` | VARCHAR(500) | non | avertissement en haut des fiches (V5) |
| `tagline` | VARCHAR(150) | non | ligne courte de la carte de l'accueil (V8) |
| `coming_soon` | BOOLEAN | oui | jeu annoncé sans base de données (V8), faux par défaut |

### CATÉGORIE (`categories`)
Une rubrique d'un jeu : characters, weapons, artefacts, epiphanies, catalysts.

| Attribut | Type SQL | Obligatoire | Remarque |
|---|---|---|---|
| 🔑 `id` | BIGINT | oui | identifiant |
| `slug` | VARCHAR(100) | oui | **unique dans son jeu** (règle RG2) |
| `name` | VARCHAR(100) | oui | |
| `description` | VARCHAR(255) | non | texte de la tuile (V2) |
| `image` | VARCHAR(255) | non | image de la tuile (V2) |
| `position` | INTEGER | oui | ordre d'affichage, ≥ 0, sans unicité (V2) |
| `intro` | VARCHAR(255) | non | phrase de la page de liste (V4) |
| `item_name` | VARCHAR(50) | non | nom d'une fiche au singulier, « weapon » (V4) |
| `card_style` | VARCHAR(20) | oui | `card`, `contain`, `tile` ou `portrait` (V6, V7) |
| `has_details` | BOOLEAN | oui | les fiches ont-elles une page détaillée ? (V6) |

### FICHE (`entries`)
Un élément d'une catégorie : une arme, un personnage, un artefact…

| Attribut | Type SQL | Obligatoire | Remarque |
|---|---|---|---|
| 🔑 `id` | BIGINT | oui | identifiant |
| `slug` | VARCHAR(100) | oui | **unique dans sa catégorie** (règle RG3) |
| `name` | VARCHAR(150) | oui | |
| `short_name` | VARCHAR(100) | non | nom court des cartes (V4) |
| `rarity` | SMALLINT | non | nombre d'étoiles, > 0 |
| `image` | VARCHAR(255) | non | chemin de l'image (icône pour un personnage) |
| `release_date` | DATE | non | date de sortie (V3) |
| `updated_at` | TIMESTAMPTZ | non | dernière modification par l'admin, « Last updated » (V11) |

### UTILISATEUR (`users`)
Un compte du site.

| Attribut | Type SQL | Obligatoire | Remarque |
|---|---|---|---|
| 🔑 `id` | BIGINT | oui | identifiant |
| `email` | VARCHAR(255) | oui | **unique**, en minuscules |
| `password_hash` | VARCHAR(255) | non | hash BCrypt, jamais le mot de passe |
| `username` | VARCHAR(30) | oui | **unique**, sans tenir compte des majuscules (V10) |
| `role` | VARCHAR(10) | oui | `USER` ou `ADMIN` |
| `discord_id` | VARCHAR(30) | non | **unique** ; prévu pour la connexion Discord (pas encore codée) |
| `created_at` | TIMESTAMPTZ | oui | date d'inscription |

### TIER LIST (`tier_lists`)
Un classement des personnages d'un jeu.

| Attribut | Type SQL | Obligatoire | Remarque |
|---|---|---|---|
| 🔑 `id` | BIGINT | oui | identifiant |
| `title` | VARCHAR(150) | oui | |
| `intro` | VARCHAR(300) | non | phrase sous le titre (V9) |
| `patch` | VARCHAR(30) | non | version du jeu classée, « Patch CBT2 » (V9) |
| `updated_at` | TIMESTAMPTZ | oui | date de mise à jour ; la page affiche la tier list la plus récente du jeu |

### TIER (`tier_list_tiers`, V9)
Le libellé et l'explication d'un niveau (SSS, S, A…) dans une tier list (« SSS = Top of the meta »).

| Attribut | Type SQL | Obligatoire | Remarque |
|---|---|---|---|
| 🔑 `id` | BIGINT | oui | identifiant |
| `tier` | VARCHAR(3) | oui | `SSS`, `S`, `A`, `B`, `C` ou `D` ; **unique dans sa tier list** (RG8) |
| `label` | VARCHAR(50) | oui | « Top of the meta » |
| `description` | VARCHAR(300) | non | |

### FILTRE (`category_filters`, V7)
Un groupe de filtres d'une page de liste (« Element », « Role » pour les personnages).

| Attribut | Type SQL | Obligatoire | Remarque |
|---|---|---|---|
| 🔑 `id` | BIGINT | oui | identifiant |
| `attribute` | VARCHAR(50) | oui | nom du champ du détail MongoDB, « element » ; **unique dans sa catégorie** (RG6) |
| `label` | VARCHAR(50) | oui | titre affiché, « Element » |
| `icon_folder` | VARCHAR(50) | non | dossier des icônes, « elements » |
| `position` | INTEGER | oui | ordre des groupes sur la page |

### ÉVÉNEMENT D'AUDIT (`audit_events`, V11)
Une trace d'une action de l'admin sur une fiche (création, modification, suppression).

| Attribut | Type SQL | Obligatoire | Remarque |
|---|---|---|---|
| 🔑 `id` | BIGINT | oui | identifiant |
| `username` | VARCHAR(30) | oui | pseudo **recopié** au moment de l'action |
| `action` | VARCHAR(10) | oui | `CREATE`, `UPDATE` ou `DELETE` |
| `game_slug` | VARCHAR(100) | oui | **recopié** |
| `category_slug` | VARCHAR(100) | oui | **recopié** |
| `entry_slug` | VARCHAR(100) | oui | **recopié** |
| `entry_id` | BIGINT | non | id de la fiche **recopié, sans lien** (voir RG12) |
| `changed_fields` | VARCHAR(500) | non | noms des champs modifiés, « name, rarity, data » |
| `created_at` | TIMESTAMPTZ | oui | date de l'action |

> **Pourquoi des valeurs recopiées** : un journal doit garder la trace d'une fiche même après sa suppression, et savoir qui a agi même après la suppression du compte. Ces colonnes sont une **historisation volontaire**, pas une redondance par erreur : elles décrivent la situation *au moment de l'action*.

---

## 2. Les associations

| Association (verbe) | Entité A | Card. A | Entité B | Card. B | Justification |
|---|---|---|---|---|---|
| **POSSÉDER** | JEU | 0,n | CATÉGORIE | 1,1 | Un jeu possède plusieurs catégories, mais peut n'en avoir aucune (Genshin Impact, annoncé). Une catégorie appartient à un seul jeu, et toujours à un. |
| **RANGER** | CATÉGORIE | 0,n | FICHE | 1,1 | Une catégorie range plusieurs fiches, et peut être vide juste après sa création. Une fiche est rangée dans une seule catégorie, et toujours dans une. |
| **FILTRER** | CATÉGORIE | 0,n | FILTRE | 1,1 | Une catégorie peut avoir plusieurs filtres (personnages : élément et rôle) ou aucun (armes). Un filtre appartient à une seule catégorie. |
| **CLASSER** | JEU | 0,n | TIER LIST | 1,1 | Un jeu peut avoir plusieurs tier lists (la page affiche la plus récente) ou aucune. Une tier list porte sur un seul jeu. |
| **DÉFINIR** | TIER LIST | 0,n | TIER | 1,1 | Une tier list définit le libellé de ses niveaux (au plus un par niveau, RG8), éventuellement aucun. Un libellé appartient à une seule tier list. |
| **PLACER** *(porteuse)* | TIER LIST | 0,n | FICHE | 0,n | Une tier list place plusieurs fiches ; une fiche peut être placée dans plusieurs tier lists, ou dans aucune (une arme). Voir partie 3. |
| **METTRE EN FAVORI** *(porteuse)* | UTILISATEUR | 0,n | FICHE | 0,n | Un utilisateur met en favori autant de fiches qu'il veut, ou aucune ; une fiche peut être le favori de plusieurs utilisateurs, ou d'aucun. Voir partie 3. |
| **EFFECTUER** | UTILISATEUR | 0,n | ÉVÉNEMENT D'AUDIT | 0,1 | Un admin effectue plusieurs actions tracées (un simple utilisateur aucune). Un événement a été effectué par au plus un compte : **0** parce que le lien est effacé quand le compte est supprimé (`ON DELETE SET NULL`), l'événement restant au journal. |

**Pas d'association entre ÉVÉNEMENT D'AUDIT et FICHE.** C'est un choix : une association imposerait que la fiche existe encore, alors que l'événement `DELETE` doit justement survivre à la fiche. La fiche est donc désignée par des valeurs recopiées (`game_slug`, `category_slug`, `entry_slug`, `entry_id`), sans clé étrangère.

### Option : identifiants relatifs
Les règles RG2, RG3, RG6 et RG8 disent qu'un slug (ou un attribut, ou un niveau) n'est unique **qu'à l'intérieur** de l'entité « mère ». En Merise, on peut le représenter par une **identification relative** : l'identifiant de CATÉGORIE serait alors (`id` du jeu, `slug`).

Choix retenu pour le MCD : **garder l'identifiant `id` sur chaque entité** (c'est ce que fait la base) et écrire ces unicités comme **règles de gestion** (ci-dessous). Si tu préfères montrer l'identification relative dans Looping, elle se place sur la patte (1,1) de POSSÉDER, RANGER, FILTRER et DÉFINIR. Dans ce cas, explique à l'oral que la base utilise un identifiant technique `id` et garantit la même règle par une contrainte `UNIQUE` (`uq_categories_game_slug`…).

### Règles de gestion
À mettre sous le MCD, ou en commentaire dans Looping. Elles viennent des contraintes `UNIQUE` et `CHECK` du script SQL.

| N° | Règle | Contrainte SQL |
|---|---|---|
| RG1 | Le slug d'un jeu est unique sur tout le site. | `uq_games_slug` |
| RG2 | Le slug d'une catégorie est unique dans son jeu. | `uq_categories_game_slug` |
| RG3 | Le slug d'une fiche est unique dans sa catégorie (une arme et un personnage peuvent avoir le même). | `uq_entries_category_slug` |
| RG4 | L'email, le pseudo (sans tenir compte des majuscules) et l'identifiant Discord d'un compte sont uniques. | `uq_users_email`, `uq_users_username_lower`, `uq_users_discord_id` |
| RG5 | Un compte a au moins un moyen de connexion : un mot de passe ou un identifiant Discord. | `chk_users_login_method` |
| RG6 | Une catégorie n'a qu'un filtre par attribut. | `uq_category_filters_category_attribute` |
| RG7 | Une fiche n'apparaît qu'une fois dans une tier list. | `uq_tier_list_items_list_entry` |
| RG8 | Une tier list n'a qu'un libellé par niveau. | `uq_tier_list_tiers_list_tier` |
| RG9 | Un niveau est SSS, S, A, B, C ou D. | `chk_tier_list_items_tier`, `chk_tier_list_tiers_tier` |
| RG10 | Un rôle est USER ou ADMIN. | `chk_users_role` |
| RG11 | Une fiche ne peut être mise en favori qu'une fois par le même utilisateur. | `pk_favorites` |
| RG12 | Un événement d'audit reste au journal après la suppression de la fiche ou du compte concerné. | pas de clé étrangère vers `entries` ; `ON DELETE SET NULL` vers `users` |

---

## 3. Les associations porteuses de données

Une association porteuse a ses propres attributs : ils ne décrivent ni l'une ni l'autre des entités seules, mais **le lien entre les deux**.

### METTRE EN FAVORI (`favorites`)
| Attribut | Type SQL | Obligatoire | Pourquoi il est sur l'association |
|---|---|---|---|
| `created_at` | TIMESTAMPTZ | oui | la date à laquelle *cet* utilisateur a mis *cette* fiche en favori : elle n'a de sens ni pour l'utilisateur seul, ni pour la fiche seule |

### PLACER (`tier_list_items`)
| Attribut | Type SQL | Obligatoire | Pourquoi il est sur l'association |
|---|---|---|---|
| `tier` | VARCHAR(3) | oui | Cinderella est en SSS *dans cette tier list* ; dans une autre, elle pourrait être en S |
| `position` | INTEGER | oui | son ordre *dans ce niveau de cette tier list*, ≥ 0 |

Dans Looping : créer l'association, puis lui ajouter ses attributs (elle s'affiche alors comme un ovale avec une liste d'attributs).

---

## 4. Ce qui n'apparaît pas dans le MCD

| Élément | Où il est | Pourquoi il n'est pas dans le MCD |
|---|---|---|
| Les **clés étrangères** (`game_id`, `category_id`, `entry_id`, `user_id`, `tier_list_id`) | toutes les tables | Le MCD montre des **associations**, pas des colonnes. Les clés étrangères sont la **traduction** des associations dans le modèle logique (partie 5). |
| `entries.version` | V11 | Colonne technique du **verrou optimiste** (Hibernate l'augmente à chaque modification). Ce n'est pas une information sur la fiche. |
| `users.token_version` | V10 | Colonne technique de **sécurité** : elle sert à rendre invalides tous les anciens JWT d'un compte. |
| `flyway_schema_history` | créée par Flyway | Table de l'outil de migration (versions appliquées, sommes de contrôle). Aucune donnée métier. |
| Les **index** (`idx_…`) | V1, V11 | Choix de performance du modèle **physique**. |
| Les règles `ON DELETE` (`RESTRICT`, `CASCADE`, `SET NULL`) | V1, V7, V9, V11 | Comportement du modèle **physique**. Elles découlent des cardinalités et des règles de gestion (partie 5). |
| **MongoDB** : collection `entry_details` | base NoSQL | MongoDB n'est **pas relationnel** : un document par fiche, de forme libre selon la catégorie (`data`), sans schéma fixe, sans clé étrangère ni jointure. Merise décrit des données structurées et leurs liens ; un contenu dont la forme change d'une catégorie à l'autre n'entre pas dans un MCD. |

### À écrire à côté du MCD : le lien avec MongoDB
Une fiche (`entries`) a **au plus un** document détaillé dans MongoDB (`entry_details`). Le lien ne se fait pas par un `id`, mais par trois valeurs :

| MongoDB | PostgreSQL |
|---|---|
| `game` | `games.slug` |
| `category` | `categories.slug` |
| `slug` | `entries.slug` |

```json
{ "game": "silver-palace", "category": "weapons", "slug": "bloodbath",
  "data": { "stats": { "atk": 48 }, "effect": ["R1 …", "R5 …"] } }
```

- Les trois champs sont nécessaires, car un slug n'est unique que dans sa catégorie (RG3). Un **index unique** sur (`game`, `category`, `slug`) garantit un seul document par fiche.
- Aucune base ne vérifie ce lien : c'est le code qui le garantit (`AdminEntryService` : « PostgreSQL décide, MongoDB suit »), et le **contrôle de cohérence** de l'espace admin liste les écarts (documents sans fiche, fiches sans document).
- Dans le dossier, on peut le dessiner à côté du MCD comme un **cadre séparé, relié en pointillés à FICHE**, avec la mention « lien applicatif, hors du modèle relationnel ».

---

## 5. Passage du MCD au modèle physique

### Les règles de passage utilisées
1. **Chaque entité devient une table.** Son identifiant devient la clé primaire (`pk_<table>`), générée par PostgreSQL (`GENERATED BY DEFAULT AS IDENTITY`).
2. **Association (0,n)–(1,1)** : pas de table. La clé primaire du côté « n » descend comme **clé étrangère** dans la table du côté (1,1). Le minimum **1** donne une colonne **NOT NULL**.
3. **Association (0,n)–(0,1)** : même règle, mais le minimum **0** donne une clé étrangère qui **accepte NULL**.
4. **Association (0,n)–(0,n)** : elle devient une **table**. Sa clé primaire est formée des deux clés étrangères, et ses attributs deviennent des colonnes.

### Association par association

| Association | Cardinalités | Règle | Résultat dans le modèle physique | Suppression |
|---|---|---|---|---|
| POSSÉDER | JEU 0,n – CATÉGORIE 1,1 | 2 | `categories.game_id` NOT NULL → `fk_categories_game` | `ON DELETE RESTRICT` : on ne peut pas supprimer un jeu qui a encore des catégories, ce qui protège contre une suppression en chaîne par erreur |
| RANGER | CATÉGORIE 0,n – FICHE 1,1 | 2 | `entries.category_id` NOT NULL → `fk_entries_category` | `RESTRICT`, même raison |
| FILTRER | CATÉGORIE 0,n – FILTRE 1,1 | 2 | `category_filters.category_id` NOT NULL → `fk_category_filters_category` | `CASCADE` : un filtre n'a pas de sens sans sa catégorie |
| CLASSER | JEU 0,n – TIER LIST 1,1 | 2 | `tier_lists.game_id` NOT NULL → `fk_tier_lists_game` | `RESTRICT` |
| DÉFINIR | TIER LIST 0,n – TIER 1,1 | 2 | `tier_list_tiers.tier_list_id` NOT NULL → `fk_tier_list_tiers_tier_list` | `CASCADE` : un libellé n'a pas de sens sans sa tier list |
| EFFECTUER | UTILISATEUR 0,n – ÉVÉNEMENT 0,1 | 3 | `audit_events.user_id` **NULL autorisé** → `fk_audit_events_user` | `SET NULL` : le compte supprimé disparaît du lien, l'événement reste (le pseudo recopié dit encore qui c'était) |
| METTRE EN FAVORI | UTILISATEUR 0,n – FICHE 0,n | 4 | table `favorites` : clé primaire **(`user_id`, `entry_id`)** = `pk_favorites` ; colonne `created_at` | `CASCADE` des deux côtés : un favori n'a pas de sens sans son utilisateur ou sa fiche (et supprimer un compte efface ses favoris, droit à l'effacement du RGPD) |
| PLACER | TIER LIST 0,n – FICHE 0,n | 4, avec un écart | table `tier_list_items` : colonnes `tier`, `position` ; voir ci-dessous | `CASCADE` des deux côtés |

**L'écart de `tier_list_items`.** La règle 4 donnerait une clé primaire (`tier_list_id`, `entry_id`). La table a en fait sa propre clé primaire `id`, **et** une contrainte `uq_tier_list_items_list_entry UNIQUE (tier_list_id, entry_id)`. La règle du MCD (une fiche une seule fois par tier list, RG7) est donc garantie de la même façon. C'est un choix d'implémentation fait dès V1 : un identifiant simple pour l'entité JPA. À l'oral : « le couple reste unique, comme le demande le MCD ; l'`id` est un identifiant technique en plus ». `favorites`, elle, suit exactement la règle 4.

### Index ajoutés sur les clés étrangères
PostgreSQL ne crée pas d'index sur une clé étrangère. Un index n'est ajouté que si la colonne n'est pas déjà **en tête** d'une clé primaire ou d'un `UNIQUE` (détail dans `journal.md`, étape 1, « Index sur les clés étrangères ») :

| Clé étrangère | Index utilisé |
|---|---|
| `categories.game_id` | `uq_categories_game_slug` (en tête) |
| `entries.category_id` | `uq_entries_category_slug` (en tête) |
| `category_filters.category_id` | `uq_category_filters_category_attribute` (en tête) |
| `tier_lists.game_id` | `idx_tier_lists_game` (ajouté) |
| `tier_list_tiers.tier_list_id` | `uq_tier_list_tiers_list_tier` (en tête) |
| `tier_list_items.tier_list_id` | `uq_tier_list_items_list_entry` (en tête) |
| `tier_list_items.entry_id` | `idx_tier_list_items_entry` (ajouté) |
| `favorites.user_id` | `pk_favorites` (en tête) |
| `favorites.entry_id` | `idx_favorites_entry` (ajouté) |
| `audit_events.user_id` | `idx_audit_events_user` (ajouté) |

`idx_audit_events_created_at` n'est pas lié à une clé étrangère : il sert au tri du journal, du plus récent au plus ancien.

### Modèle logique (MLD) en notation texte
Clé primaire soulignée dans le dossier (ici en **gras**), clé étrangère précédée de `#`.

- games (**id**, slug, name, description, logo, banner, notice, tagline, coming_soon)
- categories (**id**, #game_id, slug, name, description, image, position, intro, item_name, card_style, has_details)
- entries (**id**, #category_id, slug, name, short_name, rarity, image, release_date, updated_at, version)
- category_filters (**id**, #category_id, attribute, label, icon_folder, position)
- users (**id**, email, password_hash, username, role, discord_id, created_at, token_version)
- favorites (**#user_id, #entry_id**, created_at)
- tier_lists (**id**, #game_id, title, intro, patch, updated_at)
- tier_list_tiers (**id**, #tier_list_id, tier, label, description)
- tier_list_items (**id**, #tier_list_id, #entry_id, tier, position)
- audit_events (**id**, #user_id, username, action, game_slug, category_slug, entry_slug, entry_id, changed_fields, created_at)

Dans le MLD, les colonnes techniques `version` et `token_version` réapparaissent : elles existent dans la base, même si elles n'ont pas leur place dans le MCD. Le MLD que Looping génère à partir du MCD ne les contiendra donc pas : les signaler par une note sous le MLD, ou présenter le MLD texte ci-dessus.

Le **modèle physique** est le script SQL lui-même : `V1__create_tables.sql` pour la création, puis V2 à V11 pour les modifications (le dossier peut montrer V1 et une migration de modification, voir `sources.md`).
