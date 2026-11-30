# Plan de l'étape 4 : espace d'administration des fiches

Ce fichier est relu au début de chaque sous-étape. Une case cochée = fait, testé et vérifié dans le navigateur.
**Statut : validé** (les 8 questions acceptées, avec trois précisions : jeu d'essai qui respecte les fiches modifiées par l'admin, 404 pour un connecté non ADMIN sur `/admin`, compte ADMIN dédié dans `docs/admin.md`).

## Périmètre
- **Dans l'étape 4** : créer, modifier et supprimer une **fiche** (ligne `entries` + document `entry_details`), avec la trace de qui a fait quoi, et « Last updated » sur les fiches.
- **Hors étape 4** (plus tard) : modifier les jeux, les catégories, les filtres et les tier lists depuis l'admin ; gérer les rôles des comptes depuis l'interface ; envoi de fichiers images.

## Décisions (validées)

| Sujet | Proposition |
|---|---|
| Premier compte ADMIN | inscription normale sur le site, puis passage en ADMIN par un **script SQL documenté**, lancé à la main dans le conteneur PostgreSQL. Aucune route de l'API ne change un rôle |
| Cohérence PostgreSQL / MongoDB | **PostgreSQL décide, MongoDB suit** : l'écriture MongoDB a lieu dans la transaction PostgreSQL, juste avant le commit, et elle est **annulée à la main** (compensation) si PostgreSQL annule |
| Slug | **non modifiable** après la création (comme aujourd'hui dans `Entry`, sans setter) : il sert de clé dans les deux bases et de nom aux images |
| Champ `data` | **éditeur JSON** (zone de texte) dans un formulaire commun à toutes les catégories ; validation générique côté serveur (objet JSON, taille, profondeur, noms de clés, chemins d'images) |
| Images | **V1 : choix d'une image existante** (chemin prérempli par la convention, aperçu, chemin validé par le serveur). L'envoi de fichiers est reporté |
| Modifications simultanées | **verrou optimiste** : colonne `entries.version`, 409 si la fiche a changé depuis l'ouverture du formulaire |
| Traçabilité | table **`audit_events`**, écrite dans la **même transaction** que la modification |
| « Last updated » | colonne `entries.updated_at`, remplie par le service d'admin, `NULL` = jamais modifiée (le bloc reste caché) |
| Design | pas de maquette : composants et styles existants (`PageHero`, `SectionHeading`, `FormField`, `SearchBox`, styles `.form-*`, bouton rouge de suppression de l'espace compte) |

---

## 1. Créer le premier compte ADMIN

### Pourquoi pas par l'API
Une route « devenir admin » (ou un compte admin créé au démarrage avec un mot de passe dans `.env`) serait une porte d'entrée de plus : un bug ou un réglage oublié en production donnerait tous les droits. La règle retenue : **on ne peut devenir ADMIN qu'en ayant déjà accès à la base**, c'est-à-dire au serveur.

### Méthode proposée : inscription normale + script SQL
1. Je crée mon compte sur le site, comme n'importe qui. Le mot de passe est donc hashé par l'application (BCrypt), il ne passe jamais dans un fichier, une commande ou une variable d'environnement.
2. Je lance le script `backend/scripts/promote-admin.sql` dans le conteneur, avec l'email du compte (commande pour Git Bash, depuis la racine du projet) :
   ```bash
   set -a; source .env; set +a
   docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
     -v ON_ERROR_STOP=1 -v email="moi@exemple.fr" < backend/scripts/promote-admin.sql
   ```
3. Le script :
   ```sql
   -- Passe un compte existant en ADMIN. :'email' est une variable psql, envoyée comme une valeur
   -- (entre apostrophes, échappée par psql) : pas de SQL construit par concaténation.
   UPDATE users SET role = 'ADMIN', token_version = token_version + 1
   WHERE email = lower(:'email')
   RETURNING id, username, role;
   ```
   - `RETURNING` affiche le compte modifié : « UPDATE 0 » veut dire que l'email n'existe pas.
   - `token_version + 1` : les tokens déjà émis sont refusés, il faut se reconnecter. (Le changement de rôle les refuse déjà, car `TokenVersionConverter` compare le rôle à la base ; l'incrément le rend explicite.)
4. Un script `demote-admin.sql` fait l'inverse (`role = 'USER'`).
5. Procédure écrite dans `docs/admin.md`, avec la vérification (`SELECT id, username, role FROM users WHERE role = 'ADMIN';`).

**Autres méthodes écartées**
| Méthode | Pourquoi non |
|---|---|
| Compte admin créé au démarrage depuis `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`) | le mot de passe est écrit en clair dans un fichier du serveur ; le code de création existe en production |
| Migration Flyway qui insère un admin | un hash ou un email personnel dans Git ; même compte sur toutes les installations |
| Commande Spring (`--create-admin`) | plus de code à écrire et à tester pour un geste fait une seule fois ; le mot de passe passe dans la ligne de commande (historique du terminal) |

**Recommandations CNIL pour un compte à privilèges** : compte admin **dédié** (pas celui que j'utilise pour mes favoris), mot de passe long et unique. Double authentification et renouvellement : notés dans « Plus tard ».

---

## 2. Cohérence entre PostgreSQL et MongoDB

### Le problème
Une fiche = une ligne `entries` (PostgreSQL) + un document `entry_details` (MongoDB). Les deux bases n'ont pas de transaction commune : si l'une écrit et l'autre échoue, elles se contredisent.

- Une **transaction distribuée** (XA, « commit en deux phases ») n'est pas possible : MongoDB ne la propose pas.
- Les **transactions MongoDB** existent, mais demandent un « replica set » (plusieurs serveurs MongoDB) et ne couvrent de toute façon pas PostgreSQL.
- Une écriture MongoDB sur **un seul document** est déjà atomique : c'est notre cas (un document par fiche).

### Règle : PostgreSQL décide, MongoDB suit
- Une fiche **existe** si et seulement si sa ligne `entries` existe. C'est déjà le comportement de l'API : un document sans ligne n'est jamais lu, une ligne sans document est affichée avec `data: {}`.
- Donc les deux incohérences possibles n'ont pas la même gravité :
  | Incohérence | Effet | Gravité |
  |---|---|---|
  | Document MongoDB sans ligne PostgreSQL (« orphelin ») | invisible sur le site | faible : il est écrasé si on recrée la fiche (upsert) |
  | Ligne PostgreSQL avec un document absent ou périmé | fiche affichée sans détail, ou avec l'ancien détail | moyenne : visible |
- On choisit l'ordre pour que, en cas de panne, il ne reste au pire qu'un **orphelin MongoDB**.

### Ordre d'écriture
Tout se passe dans une méthode `@Transactional` du service :

**Création**
1. Vérifier que le slug est libre dans la catégorie (sinon 409).
2. `INSERT` dans `entries` + `INSERT` dans `audit_events`, puis `flush()` : les erreurs de contraintes PostgreSQL (UNIQUE, CHECK) arrivent **maintenant**, avant d'avoir touché MongoDB.
3. Écrire le document MongoDB (upsert sur `game`, `category`, `slug`).
4. Commit PostgreSQL.
- MongoDB échoue à l'étape 3 → exception → PostgreSQL annule tout : **rien n'est créé**.
- Le commit échoue à l'étape 4 (cas rare : connexion perdue) → **compensation** : le document MongoDB qui vient d'être écrit est supprimé.

**Modification**
1. Charger la fiche, comparer sa `version` à celle envoyée par le formulaire (sinon 409, rien n'est écrit).
2. Modifier la ligne, `updated_at`, `version`, ajouter l'événement d'audit, `flush()`.
3. Lire l'**ancien** document MongoDB (gardé en mémoire), puis écrire le nouveau.
4. Commit PostgreSQL.
- MongoDB échoue → PostgreSQL annule : rien ne change.
- Le commit échoue → compensation : l'ancien document est remis.

**Suppression**
1. Supprimer la ligne et ajouter l'événement d'audit, `flush()` (les favoris et les places dans les tier lists partent avec, `ON DELETE CASCADE`).
2. Commit PostgreSQL.
3. **Après** le commit seulement, supprimer le document MongoDB.
- Si cette suppression échoue, il reste un orphelin invisible : c'est le cas le moins grave. Le contraire (supprimer MongoDB d'abord) pourrait laisser une fiche visible sans son détail.

### Comment la compensation est déclenchée
Spring permet d'enregistrer, pendant une transaction, du code à lancer **après** sa fin (`TransactionSynchronizationManager.registerSynchronization`, méthodes `afterCommit` et `afterCompletion`). On s'en sert à deux endroits :
- `afterCompletion` avec le statut « annulée » → on défait l'écriture MongoDB (création, modification) ;
- `afterCommit` → on supprime le document MongoDB (suppression).

C'est une version très simple du modèle « saga » : chaque étape a une action qui la défait.

### Le dernier cas et la vérification
Si la compensation elle-même échoue (MongoDB injoignable à ce moment-là), le service écrit une erreur dans les logs avec les trois clés (`game`, `category`, `slug`) et l'erreur est remontée à l'admin (500, message général).
Un **contrôle de cohérence** (sous-étape 4e) liste les documents sans ligne et les lignes sans document, pour les repérer et les corriger.

### Tests prévus
- Intégration (vraies bases) : le dépôt MongoDB est remplacé par un **espion** (`@MockitoSpyBean`) qui lance une exception → la ligne PostgreSQL n'existe pas, aucun événement d'audit.
- Compensation : la transaction est forcée à échouer après l'écriture MongoDB → le document est supprimé (création) ou remis (modification).
- Suppression : le document MongoDB n'est supprimé qu'après le commit.

---

## 3. Éditer le champ `data` sans formulaire par catégorie

### Les options
| Option | Avantages | Inconvénients |
|---|---|---|
| **A. Éditeur JSON** (zone de texte, `data` affiché avec `JSON.stringify(data, null, 2)`) | un seul formulaire pour tous les jeux et toutes les catégories ; aucune dépendance ; un nouveau jeu ne demande aucun code | il faut connaître la forme attendue ; une faute de frappe dans un nom de clé n'est pas détectée |
| B. Formulaire généré à partir d'un **schéma par catégorie** (JSON Schema rangé en base) | formulaire guidé, validation précise champ par champ | une librairie de validation côté Java (dépendance), un générateur de formulaire côté front, un schéma à écrire pour chaque catégorie |
| C. Formulaire généré à partir de la **forme d'un document existant** | pas de schéma à écrire | composant récursif complexe (listes, objets imbriqués, traductions) ; une fiche vide n'a pas de forme à suivre |

**Proposition : A pour la V1**, avec deux aides :
- bouton **« Copy structure from… »** : préremplit `data` avec le document d'une autre fiche de la même catégorie (Bloodbath pour une nouvelle arme). L'admin part d'une forme correcte au lieu d'une page blanche ;
- vérification dans le navigateur avant l'envoi (`JSON.parse`) avec le message d'erreur sous le champ, comme les autres formulaires. C'est un confort : le serveur revérifie tout.

L'option B reste l'évolution naturelle, et elle suit la règle « des données, pas du code » (le schéma serait une colonne de `categories`). Elle est notée dans « Plus tard ».

### Le reste du formulaire
Les champs communs (`slug` à la création, `name`, `shortName`, `rarity`, `image`, `releaseDate`) sont des champs classiques `FormField`, validés par Bean Validation, comme l'inscription.

### Validation côté serveur
DTO `EntryWriteRequest` (un record), avec seulement les champs autorisés :
| Champ | Règle |
|---|---|
| `slug` (création seulement) | règles de `SlugRules` (minuscules, chiffres, tirets, 100 caractères max), sans `_` |
| `name` | `@NotBlank`, `@Size(max = 150)` (taille de la colonne) |
| `shortName` | facultatif, `@Size(max = …)` selon la colonne |
| `rarity` | facultatif, `@Min(1)` (la base vérifie aussi `rarity > 0`) |
| `image` | facultatif, `@Pattern` : `^/images/[a-z0-9-]+/[a-z0-9-]+/[a-z0-9-]+(_[a-z]+)?\.webp$` |
| `releaseDate` | facultatif, date ISO |
| `version` (modification seulement) | `@NotNull` |
| `data` | `@NotNull` + contrainte `@ValidEntryData` (ci-dessous) |

**`@ValidEntryData`** : une contrainte Bean Validation écrite à la main, sur le modèle de `@ValidPassword`, qui parcourt l'objet :
- c'est un **objet** JSON (`Map`), pas une liste ni une valeur seule ;
- **profondeur** au plus 10 niveaux et **taille** au plus 100 Ko une fois écrit en JSON : un document énorme ou très imbriqué ne doit pas pouvoir ralentir le serveur ou MongoDB ;
- **noms de clés** : lettres, chiffres, `_` et `-` seulement, jamais de `$` en tête ni de `.`. Dans MongoDB, `$` désigne un opérateur (`$set`, `$where`) et `.` un chemin (`a.b`) : on refuse ces clés plutôt que de compter sur leur traitement par Spring Data ;
- toute valeur rangée sous une clé `images` doit respecter le même `@Pattern` que `image` : pas de `javascript:…`, pas d'adresse d'un autre site ;
- les erreurs disent **où** est le problème (`data.levelStats[2].values : …`), sans recopier la valeur.

Le jeu, la catégorie et le slug d'une modification viennent de l'**adresse**, jamais du corps : on ne peut pas déplacer une fiche dans un autre jeu en changeant le JSON envoyé (« mass assignment »).

### Risque côté affichage
Un `data` valide pour le serveur peut avoir une forme que le modèle React n'attend pas (une liste à la place d'un objet). Aujourd'hui, une section sans données est cachée, mais une donnée de mauvaise forme peut faire planter la page.
- Ajout d'un **« error boundary »** React autour du modèle de fiche dans `EntryPage` : si l'affichage plante, la fiche affiche son en-tête et un message, au lieu d'une page blanche.
- Après l'enregistrement, le formulaire propose un lien **« View entry »** pour vérifier tout de suite.

---

## 4. Images : envoi de fichiers ou choix d'une image existante

### Situation actuelle
Les images sont dans `frontend/public/images/`, **commitées dans Git**, avec leurs versions réduites créées par `npm run images` (sharp, Node). `images.test.js` vérifie qu'aucune ne manque. Le back ne sert aucune image.

### Comparaison
| | A. Envoi de fichiers par l'admin | B. Choix d'une image existante (V1) |
|---|---|---|
| Fonctionnement | `POST` multipart ; le back contrôle, renomme et range le fichier dans un dossier qu'il sert lui-même | l'image est ajoutée au dépôt (`frontend/public/images/…`, `npm run images`, commit) ; l'admin choisit son chemin |
| Avantages | l'admin est autonome, sans passer par Git ni par un déploiement | **aucune surface d'attaque** liée aux fichiers ; versions réduites et test des images conservés ; images versionnées et sauvegardées avec le code ; aucune dépendance |
| Risques et coûts | **fichier piégé** : un SVG peut contenir du JavaScript (XSS stockée), un fichier peut se faire passer pour une image (type annoncé faux) ; **traversée de répertoire** si le nom du client est utilisé (`../../`) ; **remplissage du disque** ; dossier à garder hors du code, sur un volume Docker sauvegardé ; **pas de versions réduites** (sharp est en Node, le back en Java), donc `resizedImage()` pointerait vers des fichiers absents ; Java ne lit pas le webp sans librairie | l'admin dépend d'un déploiement pour une nouvelle image ; une fiche peut pointer vers une image pas encore déployée |
| Contrôles nécessaires | taille max (`spring.servlet.multipart.max-file-size`), type vérifié par les **premiers octets** (`RIFF….WEBP`) et pas par l'extension ni le `Content-Type`, **refus des SVG**, nom calculé par le serveur (slug), dossier fixe, en-tête `X-Content-Type-Options: nosniff` | chemin validé par `@Pattern` (dossier `/images/`, `.webp`, pas d'adresse externe) |

**Proposition : B pour la V1.** Le formulaire :
- préremplit le chemin selon la convention (`/images/<jeu>/<catégorie>/<slug>.webp`), modifiable ;
- affiche un **aperçu** avec `EntryImage` : si le fichier n'existe pas encore, on voit l'image par défaut, ce qui signale le problème tout de suite ;
- pour les personnages, `data.images.card` et `.full` sont dans l'éditeur JSON, contrôlés par la même règle.

L'envoi de fichiers (A) est noté dans « Plus tard », avec la liste des contrôles ci-dessus.

---

## 5. Traçabilité (OWASP A09) et « Last updated »

### Table `audit_events`
Une ligne par création, modification ou suppression d'une fiche.
- **Même transaction** que la modification : si l'événement ne peut pas être écrit, la modification est annulée. Il ne peut pas y avoir de changement sans trace.
- `user_id` → `users`, en **`ON DELETE SET NULL`** : si le compte admin est supprimé, l'événement reste. Le pseudo est **recopié** (`username`) pour savoir encore qui l'a fait.
- `entry_id` **sans clé étrangère** : la trace d'une fiche supprimée doit rester.
- Les trois slugs sont recopiés : on sait de quelle fiche il s'agit même après sa suppression.
- `changed_fields` : la liste des champs modifiés (`name, rarity, data`), pas leur contenu, pour garder la table légère.
- Aucune route ne modifie ni ne supprime un événement.
- **RGPD** : le pseudo d'un admin est une donnée personnelle. Proposition : conservation **1 an**, mentionnée dans la Privacy Policy (base légale : intérêt légitime, sécurité du site). Purge automatique chaque nuit, ajoutée à la 4e.

### Logs applicatifs
- Chaque action admin est aussi écrite dans les logs (`INFO`, id de l'admin, action, les trois slugs).
- Les **refus** sur `/api/admin/**` (401, 403) sont écrits en `WARN` avec l'id du compte (s'il est connecté) et l'IP : un compte USER qui essaie les routes admin doit se voir.
- Les échecs de compensation MongoDB en `ERROR` (voir partie 2).

### « Last updated »
- `entries.updated_at TIMESTAMPTZ`, **sans valeur par défaut** : les fiches déjà en base gardent `NULL`. Avec `DEFAULT now()`, toutes les fiches afficheraient la date de la migration, ce qui serait faux.
- Rempli par le service d'admin à chaque création et modification (avec la `Clock` existante, pour les tests), y compris quand seul `data` change.
- Le jeu d'essai n'y touche pas.
- `EntryDetailDto` reçoit `updatedAt`. Le front affiche « Last updated · Nov 27, 2026 » (`formatDate`) à l'endroit prévu par les maquettes des fiches, et le cache si la valeur est `null`.

### Le jeu d'essai respecte les fiches modifiées par l'admin
`DevDataSeeder` (profil `dev`) met à jour les fiches du jeu d'essai à chaque démarrage. À partir de la 4b, **une fiche dont `updated_at` n'est pas vide a été modifiée par l'admin** : le seeder la laisse telle quelle (ligne PostgreSQL et document MongoDB) et l'écrit dans les logs (`INFO`, les trois slugs). Les autres fiches sont mises à jour comme avant. Un test le vérifie.

---

## 6. Design
Pas de maquette : on reprend les composants et le style existants. Proposition :
- **Entrée** : un lien « Admin » dans la page « My account », visible seulement pour un ADMIN.
- **`/admin`** (dans `SiteLayout`) : `PageHero`, puis un `SectionHeading` par jeu avec ses catégories (nom, nombre de fiches, lien), et les derniers événements d'audit.
- **`/admin/:game/:category`** : `SearchBox`, bouton « New entry », et la liste des fiches **en tableau** (image, nom, rareté, « Last updated », lien « Edit »). Un tableau plutôt que des cartes : l'admin compare et cherche, il ne parcourt pas. Sous 640px, il devient une liste de cartes, comme le tableau des cookies.
- **`/admin/:game/:category/new`** et **`…/:slug/edit`** : `FormField` pour les champs communs, aperçu de l'image, zone de texte JSON (police à chasse fixe), boutons `.form-submit`.
- **Suppression** en deux temps, comme la suppression du compte : bouton rouge à contour, puis confirmation qui rappelle que la fiche sera retirée des favoris et des tier lists.
- **`RequireAuth role="ADMIN"`** : un visiteur comme un connecté qui n'est pas ADMIN voit la **page 404**, pas un message « accès refusé » ni la page de connexion, pour ne pas révéler que l'espace admin existe. C'est un confort : c'est le 403 du back qui protège.
- Les pages admin sont chargées à la demande (`React.lazy`, comme les autres) : un visiteur ne télécharge pas leur code.

---

## Migration nécessaire : V11
`V11__add_entry_audit.sql`
```sql
-- Date de la dernière modification par l'admin. Pas de DEFAULT : les fiches existantes gardent NULL,
-- sinon elles afficheraient toutes « Last updated » à la date de la migration.
ALTER TABLE entries ADD COLUMN updated_at TIMESTAMPTZ;

-- Verrou optimiste (@Version côté JPA) : augmente à chaque modification.
ALTER TABLE entries ADD COLUMN version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE entries ADD CONSTRAINT chk_entries_version CHECK (version >= 0);

-- Qui a modifié quoi et quand (OWASP A09)
CREATE TABLE audit_events (
    id             BIGINT GENERATED BY DEFAULT AS IDENTITY,
    user_id        BIGINT,                  -- NULL si le compte a été supprimé depuis
    username       VARCHAR(30)  NOT NULL,   -- recopié : on sait encore qui c'était
    action         VARCHAR(10)  NOT NULL,
    game_slug      VARCHAR(100) NOT NULL,
    category_slug  VARCHAR(100) NOT NULL,
    entry_slug     VARCHAR(100) NOT NULL,
    entry_id       BIGINT,                  -- pas de clé étrangère : la trace reste après la suppression
    changed_fields VARCHAR(500),
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT pk_audit_events PRIMARY KEY (id),
    CONSTRAINT fk_audit_events_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_audit_events_action CHECK (action IN ('CREATE', 'UPDATE', 'DELETE'))
);
-- Clé étrangère sans index automatique (et utile au SET NULL quand un compte est supprimé)
CREATE INDEX idx_audit_events_user ON audit_events (user_id);
-- Liste des derniers événements (ORDER BY created_at DESC)
CREATE INDEX idx_audit_events_created_at ON audit_events (created_at);
```

## Routes prévues
Toutes sous `/api/admin/**` : rôle ADMIN (règle déjà en place dans `SecurityConfig`), CSRF sur les écritures.
| Méthode et route | Réponse |
|---|---|
| `GET /api/admin/games/{game}/{category}/{slug}` | la fiche à modifier : champs communs **dont** `shortName`, `releaseDate`, `version` (absents du DTO public), et `data` |
| `POST /api/admin/games/{game}/{category}` | 201 ; 400 (validation) ; 404 (jeu ou catégorie) ; 409 (slug déjà pris) |
| `PUT /api/admin/games/{game}/{category}/{slug}` | 200 ; 400 ; 404 ; 409 (version dépassée : « This entry was changed by someone else. Reload it. ») |
| `DELETE /api/admin/games/{game}/{category}/{slug}` | 204 ; 404 |
| `GET /api/admin/audit` | les 50 derniers événements |
| `GET /api/admin/consistency` (4e) | documents sans ligne, lignes sans document |

Les listes se lisent avec les routes publiques existantes (`GET /api/games/...`).

## Dépendances
**Aucune**, ni back ni front : Bean Validation, Jackson, Spring Data et les transactions Spring sont déjà là ; l'éditeur JSON est une simple zone de texte.
Écartées pour la V1 (à demander si besoin plus tard) : un éditeur de code dans le navigateur (CodeMirror, Monaco) pour la coloration du JSON, une librairie JSON Schema côté Java.

---

## Découpage en sous-étapes

### 4a : premier admin et accès
- [x] `backend/scripts/promote-admin.sql`, `demote-admin.sql`, `docs/admin.md` (procédure Git Bash, vérification)
- [x] Logs `WARN` des refus sur `/api/admin/**` (401, 403) avec l'id et l'IP
- [x] Front : page `/admin` (jeux et catégories, sans écriture), lien « Admin » dans « My account » pour un ADMIN. Pas de composant `RequireAdmin` : `RequireAuth` reçoit une option `role`
- [x] `docs/admin.md` recommande un compte ADMIN **dédié**, distinct du compte personnel (CNIL)
- [x] Tests : 401 visiteur et 403 USER, log du refus, scripts SQL exécutés sur la base ; front : USER → page 404, ADMIN → page
- [x] Vérification à la main : promotion par le script, reconnexion obligatoire, page admin visible, 403 et log `WARN`, une colonne sur mobile
- [x] **Après vérification** : un visiteur sur `/admin` voit aussi la page 404, sans redirection vers `/login` (elle révélerait que la page existe). Limite acceptée : le code du front contient la route, la vraie protection est le 403 du back

### 4b : écriture des fiches (back)
- [x] Migration V11, `Entry` (`updatedAt`, `@Version version`), entité `AuditEvent` et son repository
- [x] `EntryWriteRequest` + `@ValidEntryData`
- [x] `AdminEntryService` : création, modification, suppression dans l'ordre de la partie 2, avec compensation ; `AuditService`
- [x] `AdminEntryController` (routes ci-dessus sauf audit et cohérence) ; 409 pour slug pris et version dépassée dans `GlobalExceptionHandler`
- [x] `updatedAt` dans `EntryDetailDto`
- [x] `DevDataSeeder` : une fiche avec `updated_at` non vide n'est pas écrasée (ni PostgreSQL ni MongoDB), log `INFO` ; test
- [x] **Ajouté pendant la 4b** : deux DTO d'écriture (`EntryCreateRequest` avec le slug, `EntryUpdateRequest` avec la version) au lieu d'un seul `EntryWriteRequest` ; `TransactionHooks` (compensation et suppression après le commit) ; `GlobalExceptionHandler` range les erreurs du corps par champ même quand l'adresse a des contraintes (`HandlerMethodValidationException`), et répond 500 avec un message général pour toute erreur imprévue
- [x] Tests unitaires (Mockito) : ordre des appels, slug pris, version dépassée, événement d'audit écrit, `updated_at` avec l'horloge simulée, `@ValidEntryData` (clé `$where`, clé avec `.`, profondeur 11, 100 Ko, image externe)
- [x] Tests d'intégration : 401, 403 USER, 403 sans CSRF pour chaque route ; MongoDB en panne → rien dans PostgreSQL ; compensation ; suppression avec favoris et tier list ; jeu ou catégorie impossible à changer par le corps
- [x] Vérification à la main (curl) : 201, 200, 409 version dépassée, 400 sur `$where`, 204 puis 404 public, journal CREATE/UPDATE/DELETE avec le pseudo, 403 USER et log `WARN`, jeu d'essai qui respecte une fiche modifiée

### 4c : formulaires (front)
- [x] Liste admin d'une catégorie (tableau, recherche, « New entry »)
- [x] Formulaire commun : champs, aperçu de l'image, éditeur JSON, « Copy structure from… », erreurs sous les champs (y compris le chemin d'erreur dans `data`), message 409
- [x] Suppression en deux temps
- [x] Error boundary autour du modèle de fiche dans `EntryPage`
- [x] Tests : corps envoyé avec CSRF, JSON invalide refusé avant l'envoi, erreurs 400 et 409 affichées, suppression confirmée, error boundary
- [x] **Ajouté pendant la 4c** : `updatedAt` dans la liste publique (`EntrySummaryDto`), pour la colonne « Last updated » ; CSS du tableau des cookies passé dans `global.css` (`.data-table`), et boutons `.btn-danger` / `.btn-row` sortis de la page du compte ; `FormField` reçoit `multiline` et `help`
- [x] Vérification dans le navigateur (desktop et téléphone) : liste et recherche, création avec copie, JSON cassé bloqué, `$where` refusé, 409 entre deux onglets et « Reload entry », pas de faux conflit, « View entry », suppression en deux temps, 404 visiteur et USER, mobile

### 4d : journal et « Last updated »
- [x] `GET /api/admin/audit`, section « Recent changes » sur `/admin`
- [x] « Last updated » sur les 4 modèles de fiches (caché si `null`)
- [x] Privacy Policy : journal des modifications des admins et durée de conservation
- [x] Tests back et front
- [x] **Ajouté pendant la 4d** : composant `EntryMeta` (« Type » et « Last updated ») à la place des 4 copies ; `formatDateTime` (heure en UTC) pour le journal ; une fiche supprimée n'a plus de lien dans « Recent changes »
- [x] Vérification dans le navigateur : 401 visiteur sur `/api/admin/audit`, « Recent changes » (ordre, heure UTC, champs modifiés, pas de lien pour une fiche supprimée), nouvelle modification en tête, « Last updated » seulement sur les fiches modifiées, paragraphe de la Privacy Policy, 404 pour un USER sans appel au journal, mobile
- La conservation d'un an annoncée par la Privacy Policy demandait une purge : elle est ajoutée à la 4e (elle était dans « Plus tard »).

### 4e : contrôle de cohérence, purge du journal et bilan
- [x] `GET /api/admin/consistency` (`ConsistencyService`, clés lues par projection dans les deux bases) et la section « Data consistency » sur `/admin` : documents orphelins en tableau, fiches sans document en liste repliée (souvent normal : 89 fiches du jeu d'essai n'ont pas de document)
- [x] Purge du journal : `AuditService.purgeOldEvents`, `@Scheduled` chaque nuit (`gamebase.audit.purge-cron` dans `application.properties`, 3 h UTC par défaut), supprime les événements de plus d'un an (`Period.ofYears(1)`, avec la `Clock`) en une requête, et écrit le nombre dans les logs
- [x] Tests : orphelin créé à la main puis détecté ; suppression MongoDB ratée après le commit → orphelin détecté ; correction en recréant la fiche ; 401 / 403 ; purge avec l'horloge simulée (limite exacte, 29 février, log) et sur la vraie base (2 ans supprimé, 11 mois gardé)
- [x] `docs/admin.md` : purge, corriger un orphelin (`mongosh`)
- [x] `securite.md`, bilan dans `journal.md`
- [x] Vérification dans le navigateur : 401 visiteur, 404 sans appel pour un USER, liste des 89 fiches sans document avec leurs liens, orphelin `ghost-blade` créé avec `mongosh`, détecté (en rouge, `WARN` dans les logs) puis corrigé en recréant la fiche, purge (1 événement supprimé, puis 0), mobile. Séparation orphelins / fiches sans document validée

---

## Failles OWASP traitées
| Mesure | Faille |
|---|---|
| `/api/admin/**` réservé à ADMIN (refus par défaut déjà en place), testé pour chaque nouvelle route ; `RequireAuth role="ADMIN"` n'est qu'un confort | A01 Broken Access Control |
| Aucun moyen de devenir ADMIN par l'API : rôle changé seulement par un script SQL lancé sur le serveur | A01, A04 Insecure Design (élévation de privilèges) |
| CSRF sur `POST`, `PUT`, `DELETE` admin (mécanisme existant) | A01 (CSRF, CWE-352) |
| DTO d'écriture limité aux champs autorisés ; jeu, catégorie et slug lus dans l'adresse ; slug non modifiable | A01 / A04 (mass assignment, CWE-915) |
| Bean Validation sur tous les champs ; clés `$…` et `.` refusées dans `data` ; requêtes Spring Data uniquement | A03 Injection (dont injection NoSQL) |
| Chemins d'images limités à `/images/…webp` ; pas d'envoi de fichiers (donc pas de SVG ni de fichier piégé) ; textes de `data` affichés par React, toujours échappés | A03 (XSS stockée) |
| Taille et profondeur de `data` limitées | A04 (épuisement des ressources, CWE-400 / CWE-770) |
| Verrou optimiste (`version`) : une modification ne peut pas en écraser une autre sans le savoir | A04 (« lost update ») |
| Ordre d'écriture, compensation et contrôle de cohérence entre les deux bases | A08 Software and Data Integrity Failures (intégrité des données) |
| `audit_events` dans la même transaction, conservé après suppression ; refus admin et échecs de compensation dans les logs | A09 Security Logging and Monitoring Failures |
| Purge nocturne du journal après un an | RGPD (limitation de la conservation, article 5) |
| Erreurs 500 avec un message général, détail seulement dans les logs | A05 Security Misconfiguration |

## Questions à valider (toutes validées : oui aux 8)
1. Premier admin par inscription + script SQL (`promote-admin.sql`) ?
2. Slug non modifiable après la création ?
3. Éditeur JSON + « Copy structure from… » pour `data`, le schéma par catégorie plus tard ?
4. Images : choix d'un chemin existant en V1, envoi de fichiers plus tard ?
5. Verrou optimiste avec `entries.version` (409) ?
6. Journal : pseudo recopié et gardé après la suppression du compte, conservation 1 an, mention dans la Privacy Policy ?
7. Design : lien « Admin » dans « My account », liste en **tableau** (cartes sous 640px) ?
8. Périmètre : seulement les fiches (pas les jeux, catégories, filtres, tier lists) pour l'étape 4 ?

## Plus tard (hors étape 4)
- Édition des jeux, catégories (textes, `card_style`, filtres) et tier lists.
- Schéma JSON par catégorie (colonne de `categories`) et formulaire généré.
- Envoi de fichiers images, avec les contrôles de la partie 4 et la création des versions réduites.
- Double authentification et durée de session plus courte pour les comptes ADMIN (CNIL, comptes à privilèges).
- Historique complet des versions d'une fiche (contenu avant / après), pour pouvoir revenir en arrière.

## Règles pour chaque sous-étape
- Explication avant de coder, petites étapes, code commenté en français.
- Tests livrés avec la fonctionnalité, dont au moins un test d'accès refusé.
- Une ligne dans `securite.md` par protection ajoutée, avec sa référence OWASP.
- Résumé dans `journal.md` à la fin de chaque sous-étape.
- Vérification de bout en bout dans le navigateur (front et back lancés par moi).
