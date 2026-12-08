# Plan de l'étape 4 : espace d'administration des fiches

Case cochée = fait, testé et vérifié dans le navigateur.
**Validé** : les 8 questions acceptées, avec trois précisions (le jeu d'essai respecte les fiches modifiées par l'admin, 404 pour un non-ADMIN sur `/admin`, compte ADMIN dédié).

## Périmètre
- **Dedans** : créer, modifier, supprimer une fiche (ligne `entries` + document `entry_details`), avec la trace de qui a fait quoi, et « Last updated ».
- **Plus tard** : jeux, catégories, filtres et tier lists depuis l'admin ; rôles depuis l'interface ; envoi d'images.

## Décisions
| Sujet | Décision |
|---|---|
| Premier ADMIN | inscription normale, puis script SQL lancé à la main. Aucune route ne change un rôle |
| Cohérence des deux bases | PostgreSQL décide, MongoDB suit ; compensation si PostgreSQL annule |
| Slug | non modifiable : clé dans les deux bases et nom des images |
| `data` | éditeur JSON commun à toutes les catégories, validation générique côté serveur |
| Images | choix d'une image existante ; envoi de fichiers reporté |
| Modifications simultanées | verrou optimiste (`entries.version`, 409) |
| Traçabilité | `audit_events`, dans la même transaction |
| « Last updated » | `entries.updated_at`, `NULL` = jamais modifiée (bloc caché) |
| Design | pas de maquette : composants existants |

---

## 1. Premier compte ADMIN
Une route « devenir admin » ou un compte créé au démarrage serait une porte d'entrée de plus. Règle : **on ne devient ADMIN qu'avec un accès à la base**.

1. Je crée mon compte sur le site : le mot de passe est hashé par l'application, il n'est jamais dans un fichier.
2. Je lance le script avec l'email :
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
   `RETURNING` montre le compte modifié ; `token_version + 1` force la reconnexion.
4. `demote-admin.sql` fait l'inverse. Procédure dans `docs/admin.md`.

**Méthodes écartées**
| Méthode | Pourquoi non |
|---|---|
| Compte créé au démarrage depuis `.env` | mot de passe en clair sur le serveur, code de création en production |
| Migration Flyway qui insère un admin | email ou hash dans Git, même compte partout |
| Commande Spring `--create-admin` | du code pour un geste unique, mot de passe dans l'historique du terminal |

CNIL : compte admin dédié, mot de passe long et unique.

---

## 2. Cohérence entre PostgreSQL et MongoDB

### Le problème
Les deux bases n'ont pas de transaction commune. Pas de transaction distribuée (MongoDB ne la propose pas) ; les transactions MongoDB demandent un replica set et ne couvrent pas PostgreSQL. Une écriture sur un seul document MongoDB est déjà atomique.

### Règle : PostgreSQL décide, MongoDB suit
Une fiche existe si sa ligne `entries` existe. Les deux incohérences n'ont pas la même gravité :
| Incohérence | Effet | Gravité |
|---|---|---|
| Document sans ligne (orphelin) | invisible, écrasé si on recrée la fiche | faible |
| Ligne avec document absent ou périmé | fiche sans détail ou avec l'ancien | moyenne |

On ordonne les écritures pour qu'une panne laisse au pire un orphelin.

### Ordre d'écriture (méthode `@Transactional`)
**Création** : slug libre (sinon 409) → `INSERT` entries + audit, `flush()` (les contraintes PostgreSQL échouent avant MongoDB) → upsert MongoDB → commit.
MongoDB échoue : PostgreSQL annule, rien n'est créé. Le commit échoue : compensation, le document est supprimé.

**Modification** : version comparée (sinon 409) → ligne, `updated_at`, `version`, audit, `flush()` → ancien document gardé en mémoire, nouveau écrit → commit.
MongoDB échoue : rien ne change. Le commit échoue : l'ancien document est remis.

**Suppression** : ligne et audit, `flush()` (favoris et tier lists en cascade) → commit → **ensuite** suppression du document.
Si elle échoue, il reste un orphelin invisible, le cas le moins grave.

### Déclenchement de la compensation
`TransactionSynchronizationManager.registerSynchronization` : `afterCompletion` (annulée) défait l'écriture MongoDB ; `afterCommit` supprime le document. Une version simple du modèle « saga ».
Si la compensation échoue elle-même, un log `ERROR` donne les trois clés, et le contrôle de cohérence (4e) retrouve le problème.

### Tests
- Dépôt MongoDB remplacé par un espion qui échoue → rien dans PostgreSQL, pas d'audit.
- Transaction forcée à échouer après MongoDB → document supprimé ou remis.
- Suppression MongoDB seulement après le commit.

---

## 3. Éditer `data` sans formulaire par catégorie

| Option | Avantages | Inconvénients |
|---|---|---|
| **A. Éditeur JSON** | un formulaire pour tout, aucune dépendance, un nouveau jeu sans code | il faut connaître la forme |
| B. Schéma par catégorie (JSON Schema en base) | formulaire guidé | librairie Java, générateur front, un schéma par catégorie |
| C. Formulaire déduit d'un document existant | pas de schéma | composant récursif complexe, rien à suivre pour une fiche vide |

**A pour la V1**, avec « Copy structure from… » (part de la forme d'une autre fiche) et une vérification `JSON.parse` avant l'envoi. B reste l'évolution naturelle.

### Validation côté serveur
| Champ | Règle |
|---|---|
| `slug` (création) | `SlugRules`, sans `_` |
| `name` | `@NotBlank`, `@Size(max = 150)` |
| `shortName` | facultatif, taille de la colonne |
| `rarity` | facultatif, `@Min(1)` |
| `image` | facultatif, `/images/<jeu>/<dossier>/<nom>.webp` |
| `releaseDate` | facultatif, date ISO |
| `version` (modification) | `@NotNull` |
| `data` | `@NotNull` + `@ValidEntryData` |

**`@ValidEntryData`** : un objet JSON ; 10 niveaux et ~100 Ko au plus ; clés en lettres, chiffres, `_` et `-` (pas de `$` ni de `.`, opérateurs et chemins MongoDB) ; images sous `images` avec la même règle que `image` ; erreurs avec le chemin, sans recopier la valeur.
Jeu, catégorie et slug viennent de l'URL, jamais du corps (mass assignment).

### Risque côté affichage
Un `data` valide peut avoir une forme inattendue pour React : un error boundary autour du modèle de fiche évite la page blanche. Lien « View entry » après l'enregistrement.

---

## 4. Images : envoi ou choix d'une image existante

Aujourd'hui les images sont dans `frontend/public/images/`, commitées, avec leurs versions réduites (`npm run images`) et `images.test.js`.

| | A. Envoi par l'admin | **B. Image existante (V1)** |
|---|---|---|
| Avantages | admin autonome | aucune surface d'attaque liée aux fichiers, versions réduites et test gardés, images versionnées |
| Risques | SVG avec JavaScript, faux type, `../`, disque plein, pas de versions réduites (sharp est en Node), Java ne lit pas le webp seul | une nouvelle image demande un déploiement |
| Contrôles | taille max, type par les premiers octets, refus des SVG, nom calculé par le serveur, `nosniff` | chemin validé par `@Pattern` |

Le formulaire préremplit le chemin par convention et affiche un aperçu (`EntryImage` : image par défaut si le fichier manque).

---

## 5. Traçabilité et « Last updated »

### `audit_events`
- Même transaction : pas de changement sans trace.
- `user_id` en `ON DELETE SET NULL`, pseudo recopié : l'événement survit au compte.
- `entry_id` sans clé étrangère, slugs recopiés : la trace survit à la fiche.
- `changed_fields` : les noms des champs, pas leur contenu.
- Aucune route ne modifie un événement.
- RGPD : conservation 1 an (intérêt légitime), annoncée dans la Privacy Policy, purge chaque nuit (4e).

### Logs
- Chaque action admin en `INFO`.
- Refus sur `/api/admin/**` en `WARN` avec l'id et l'IP.
- Échecs de compensation en `ERROR`.

### « Last updated »
- `updated_at` sans valeur par défaut : avec `DEFAULT now()`, toutes les fiches afficheraient la date de la migration.
- Rempli par le service d'admin (avec la `Clock`), caché si `null`.

### Jeu d'essai
Une fiche dont `updated_at` n'est pas vide a été modifiée par l'admin : `DevDataSeeder` la laisse telle quelle et le logue. Testé.

---

## 6. Design
- Lien « Admin » dans « My account », pour un ADMIN seulement.
- `/admin` : un `SectionHeading` par jeu avec ses catégories, puis les derniers événements.
- `/admin/:game/:category` : recherche, « New entry », liste **en tableau** (l'admin compare, il ne parcourt pas), en cartes sous 640px.
- `/new` et `/:slug/edit` : `FormField`, aperçu, JSON en police à chasse fixe.
- Suppression en deux temps, qui rappelle que la fiche quitte favoris et tier lists.
- Non-ADMIN : page 404, pour ne pas révéler l'admin. Le 403 du back protège.
- Pages chargées à la demande.

---

## Migration V11
```sql
-- Pas de DEFAULT now() : toutes les fiches afficheraient la date de la migration comme dernière modification.
ALTER TABLE entries ADD COLUMN updated_at TIMESTAMPTZ;

-- Augmentée par Hibernate (@Version) : une modification ne peut pas en écraser une autre sans le savoir.
ALTER TABLE entries ADD COLUMN version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE entries ADD CONSTRAINT chk_entries_version CHECK (version >= 0);

CREATE TABLE audit_events (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY,
    -- passe à NULL si le compte est supprimé, l'événement reste
    user_id BIGINT,
    -- recopié pour savoir qui c'était même après suppression du compte
    username VARCHAR(30) NOT NULL,
    action VARCHAR(10) NOT NULL,
    -- slugs recopiés pour retrouver la fiche même après sa suppression
    game_slug VARCHAR(100) NOT NULL,
    category_slug VARCHAR(100) NOT NULL,
    entry_slug VARCHAR(100) NOT NULL,
    -- pas de clé étrangère : la trace d'une fiche supprimée doit rester
    entry_id BIGINT,
    -- noms des champs seulement, pour garder la table légère
    changed_fields VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT pk_audit_events PRIMARY KEY (id),
    CONSTRAINT fk_audit_events_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_audit_events_action CHECK (action IN ('CREATE', 'UPDATE', 'DELETE'))
);
-- Pour que le SET NULL retrouve les événements d'un compte sans lire toute la table
CREATE INDEX idx_audit_events_user ON audit_events (user_id);
-- Pour la liste des derniers événements
CREATE INDEX idx_audit_events_created_at ON audit_events (created_at);
```

## Routes
Toutes sous `/api/admin/**` : ADMIN, CSRF sur les écritures.
| Route | Réponse |
|---|---|
| `GET /api/admin/games/{game}/{category}/{slug}` | la fiche à modifier, avec `shortName`, `releaseDate`, `version`, `data` |
| `POST /api/admin/games/{game}/{category}` | 201 ; 400 ; 404 ; 409 (slug pris) |
| `PUT /api/admin/games/{game}/{category}/{slug}` | 200 ; 400 ; 404 ; 409 (version dépassée) |
| `DELETE /api/admin/games/{game}/{category}/{slug}` | 204 ; 404 |
| `GET /api/admin/audit` | les 50 derniers événements |
| `GET /api/admin/consistency` | orphelins et fiches sans document |

## Dépendances
Aucune. Écartées : éditeur de code (CodeMirror, Monaco), JSON Schema côté Java.

---

## Sous-étapes

### 4a : premier admin et accès
- [x] `promote-admin.sql`, `demote-admin.sql`, `docs/admin.md` (compte dédié)
- [x] Refus sur `/api/admin/**` logués en `WARN`
- [x] Page `/admin` en lecture, lien « Admin » ; `RequireAuth` reçoit `role`
- [x] Tests : 401, 403, log, scripts exécutés sur la base ; USER → 404
- [x] Après vérification : un visiteur sur `/admin` voit aussi la 404, sans redirection vers `/login`

### 4b : écriture des fiches (back)
- [x] V11, `Entry` (`updatedAt`, `@Version`), `AuditEvent`
- [x] `EntryCreateRequest` et `EntryUpdateRequest` (au lieu d'un seul DTO), `@ValidEntryData`
- [x] `AdminEntryService` dans l'ordre de la partie 2, `TransactionHooks`, `AuditService`
- [x] `AdminEntryController` ; 409 dans `GlobalExceptionHandler`, erreurs par champ même avec des contraintes dans l'URL, 500 général pour l'imprévu
- [x] `updatedAt` dans le DTO de détail
- [x] `DevDataSeeder` respecte les fiches modifiées
- [x] Tests unitaires et d'intégration (401, 403, CSRF, MongoDB en panne, compensation, cascade, mass assignment)
- [x] Vérifié avec curl

### 4c : formulaires (front)
- [x] Liste admin en tableau, recherche, « New entry »
- [x] Formulaire commun, aperçu, JSON, « Copy structure from… », erreurs, message 409
- [x] Suppression en deux temps
- [x] Error boundary dans `EntryPage`
- [x] `updatedAt` dans la liste publique ; `.data-table`, `.btn-danger`, `.btn-row` dans `global.css` ; `FormField` reçoit `multiline` et `help`
- [x] Vérifié dans le navigateur, dont le 409 entre deux onglets et l'absence de faux conflit

### 4d : journal et « Last updated »
- [x] `GET /api/admin/audit`, « Recent changes »
- [x] « Last updated » sur les 4 modèles (`EntryMeta`)
- [x] Heure en UTC dans le journal ; pas de lien vers une fiche supprimée
- [x] Privacy Policy mise à jour
- [x] Tests back et front, vérification navigateur

### 4e : cohérence, purge et bilan
- [x] `GET /api/admin/consistency` (clés lues par projection), section « Data consistency » (89 fiches du jeu d'essai sans document : normal)
- [x] Purge nocturne des événements de plus d'un an (`Period.ofYears(1)`), nombre logué
- [x] Tests : orphelin détecté puis corrigé, purge (29 février compris), sur la vraie base
- [x] `docs/admin.md`, `securite.md`, `journal.md`
- [x] Vérifié : orphelin `ghost-blade` créé avec `mongosh`, détecté, corrigé

---

## Failles OWASP traitées
| Mesure | Faille |
|---|---|
| `/api/admin/**` réservé à ADMIN, testé par route | A01 |
| Rôle changé seulement par SQL sur le serveur | A01, A04 |
| CSRF sur les écritures | A01 (CWE-352) |
| DTO limités, jeu/catégorie/slug dans l'URL | A01, A04 (CWE-915) |
| Bean Validation, `$` et `.` refusés, Spring Data seulement | A03 (dont NoSQL) |
| Images limitées à `/images/…webp`, pas d'envoi de fichiers, React échappe | A03 (XSS stockée) |
| Taille et profondeur de `data` | A04 (CWE-400, CWE-770) |
| Verrou optimiste | A04 (lost update) |
| Ordre d'écriture, compensation, contrôle de cohérence | A08 |
| Audit dans la transaction, refus et compensations logués | A09 |
| Purge à un an | RGPD (art. 5) |
| 500 avec message général | A05 |

## Questions validées (oui aux 8)
1. Premier admin par inscription + script SQL.
2. Slug non modifiable.
3. Éditeur JSON + « Copy structure from… ».
4. Images existantes en V1.
5. Verrou optimiste (409).
6. Pseudo recopié dans le journal, 1 an, annoncé dans la Privacy Policy.
7. Lien « Admin » dans « My account », liste en tableau.
8. Seulement les fiches dans cette étape.

## Plus tard
- Édition des jeux, catégories, filtres, tier lists.
- Schéma JSON par catégorie et formulaire généré.
- Envoi d'images avec les contrôles de la partie 4.
- Double authentification et session plus courte pour les ADMIN.
- Historique complet des versions d'une fiche.

## Règles pour chaque sous-étape
- Explication avant de coder, petites étapes, code commenté en français.
- Tests avec la fonctionnalité, dont un accès refusé.
- Une ligne dans `securite.md` par protection.
- Résumé dans `journal.md`.
- Vérification dans le navigateur (front et back lancés par moi).
