# Plan de l'étape 3 : comptes utilisateurs

Ce fichier est relu au début de chaque sous-étape. Une case cochée = fait, testé et vérifié dans le navigateur.

## Décisions prises

| Sujet | Décision |
|---|---|
| Authentification | JWT signé par le back, avec le support JWT de Spring Security (encodeur et décodeur Nimbus), sans librairie tierce |
| Signature | HS256, clé d'au moins 256 bits (32 octets) lue dans `.env` (`JWT_SECRET`). L'algorithme est **imposé** au décodage : un token signé autrement (`none`, RS256…) est refusé. Le back refuse de démarrer si la clé est trop courte |
| Contenu du token | seulement `sub` (id de l'utilisateur), `role`, `ver` (`users.token_version`), `iat`, `exp`. Jamais l'email ni de donnée sensible : un JWT est signé, pas chiffré, il se lit en base64 |
| Stockage côté navigateur | cookie `access_token` : `HttpOnly` (illisible en JavaScript), `SameSite=Strict`, `Path=/`, `Secure` en production. Jamais dans le `localStorage` |
| `Secure` par profil | `gamebase.auth.cookie-secure=true` par défaut (sécurisé si on oublie le réglage), `false` seulement dans `application-dev.properties`, parce qu'on développe en http |
| Durée de vie | **7 jours** (réglable dans `application.properties`), pas de refresh token. Une durée longue est acceptable parce que `token_version` est vérifiée **à chaque requête** : un token peut être révoqué à tout moment |
| Invalidation | colonne `users.token_version`, recopiée dans le token. Elle augmente au **changement de mot de passe** et à la **suppression du compte** : tous les anciens tokens du compte sont alors refusés |
| Déconnexion | le cookie est supprimé (`Max-Age=0`) |
| « Remember me » | **retiré** du formulaire de connexion (écart avec la maquette) : le token dure 7 jours dans tous les cas |
| CSRF | protection de Spring Security **active** (le token est dans un cookie, que le navigateur envoie tout seul) |
| Mots de passe | BCrypt, au moins 12 caractères et au plus **72 octets UTF-8** (voir « Règle du mot de passe »), pas de règle de composition |
| Emails | enregistrés en minuscules et sans espaces autour, vérifié aussi par la base (CHECK) |
| Force brute | limite des échecs de connexion, en mémoire, sans dépendance |
| Énumération des comptes | messages identiques que l'email existe ou non, à la connexion et à l'inscription |
| Plus tard | Discord, emails (confirmation, mot de passe oublié). Le bouton Discord reste désactivé |
| Design | pas de nouvelle maquette : « My favorites » et l'espace compte reprennent les composants et le style existants |

## Règle du mot de passe (recommandation CNIL)
Source : délibération CNIL n° 2022-100 du 21 juillet 2022 et sa page de synthèse « Mots de passe : recommandations pour maîtriser sa sécurité ».

- La CNIL ne fixe plus une longueur unique : elle fixe une **entropie minimale** (le nombre de bits de hasard, c'est-à-dire la difficulté à deviner le mot de passe), selon les autres protections en place :
  | Cas | Entropie minimale | Exemple CNIL |
  |---|---|---|
  | Mot de passe seul | 80 bits | 12 caractères avec majuscules, minuscules, chiffres et caractères spéciaux ; ou 14 caractères avec majuscules, minuscules et chiffres ; ou une phrase de passe de 7 mots |
  | Mot de passe + **restriction des accès** (temporisation après plusieurs échecs, nombre maximal de tentatives dans un délai, blocage…) | 50 bits | |
  | Mot de passe + matériel (carte, SIM) | 13 bits | code PIN |
- Gamebase limite les tentatives (voir 3a) : on est dans le **2ᵉ cas, 50 bits**.
- La CNIL conseille aussi, quand l'utilisateur choisit lui-même son mot de passe, de **privilégier la longueur plutôt que la complexité**.
- **Règle retenue : 12 caractères minimum, sans obligation de majuscule, de chiffre ni de caractère spécial.** Même un mot de passe de 12 minuscules donne 12 × log2(26) ≈ 56 bits, au-dessus des 50 bits demandés. C'est aussi plus simple à expliquer à l'utilisateur qu'une règle de composition.
- **Les 12 caractères sont comptés en caractères Unicode** (`codePointCount`), pas avec `String.length()`, qui compte un emoji pour 2.
- **Maximum 72 octets UTF-8** : BCrypt n'utilise que les 72 premiers **octets** (pas caractères), et Spring Security refuse un mot de passe plus long. Une lettre sans accent fait 1 octet, « é » en fait 2, un emoji 4 : 72 octets peuvent donc être seulement 18 emojis. La taille est vérifiée en octets (`getBytes(UTF_8).length`) par une contrainte Bean Validation, `@ValidPassword`. Testé avec des accents et des emojis.
- Pas de renouvellement obligatoire : la CNIL l'a abandonné pour les comptes classiques (il reste conseillé pour les comptes administrateurs, à revoir à l'étape 4).
- Stockage : la CNIL demande une fonction non réversible avec un sel. BCrypt ajoute un sel aléatoire à chaque hash.
- Le texte de l'inscription (« At least 8 characters » dans la maquette) devient « At least 12 characters ».

## Dépendances à ajouter (back)
Noms vérifiés dans la nomenclature de Spring Boot 4.2.0 (`spring-boot-dependencies-4.2.0.pom`). Aucune version à écrire : le parent Spring Boot les fixe.

| Dépendance | Pourquoi |
|---|---|
| `spring-boot-starter-security` | Spring Security : filtres de sécurité, règles d'accès par route, CSRF, `BCryptPasswordEncoder`, en-têtes de sécurité par défaut |
| `spring-boot-starter-security-oauth2-resource-server` | lecture et vérification des JWT par Spring Security. Il apporte `spring-security-oauth2-jose`, qui contient l'encodeur et le décodeur **Nimbus** (`NimbusJwtEncoder`, `NimbusJwtDecoder`). Spring Boot 4 a renommé ce starter (l'ancien nom `spring-boot-starter-oauth2-resource-server` existe encore mais est déprécié). Pas de librairie JWT tierce (jjwt, auth0…) |
| ~~`spring-boot-starter-security-test` (test)~~ | **finalement pas ajoutée** : son outil `csrf()` remplace le stockage du token CSRF (cookie) par une session pour tous les tests suivants. Les tests utilisent donc le vrai mécanisme, comme le front (`GET /api/auth/csrf` puis cookie + en-tête) |
| `spring-boot-starter-webmvc-test` (test) | `@AutoConfigureMockMvc` : MockMvc **avec les filtres de sécurité**. Les tests actuels (`standaloneSetup`) ne passent pas par Spring Security, ils ne peuvent donc pas tester un 401 ou un 403 |

**Front : aucune dépendance.** `fetch` envoie les cookies tout seul (même origine), et le cookie CSRF se lit avec `document.cookie`.

## Migration nécessaire : V10
`V10__add_user_token_version.sql`
```sql
ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD CONSTRAINT chk_users_token_version CHECK (token_version >= 0);
-- Le service met l'email en minuscules ; la base le vérifie aussi (défense en profondeur)
ALTER TABLE users ADD CONSTRAINT chk_users_email_lowercase CHECK (email = lower(email));
-- "Bob" et "bob" ne peuvent pas coexister (usurpation d'un pseudo) : unicité sans tenir compte de la casse
CREATE UNIQUE INDEX uq_users_username_lower ON users (lower(username));
```
- `DEFAULT 0` : les lignes existantes restent valides (même raison que `categories.position` en V2).
- L'unicité sur `lower(username)` ne peut pas s'écrire avec `CONSTRAINT … UNIQUE` (PostgreSQL n'accepte qu'une liste de colonnes) : c'est un index unique, nommé avec le préfixe `uq_`. L'ancienne contrainte `uq_users_username` reste (elle ne gêne pas).
- Pas de migration pour les favoris : la table `favorites` existe depuis V1.

## Sous-étape 3a : back

### Routes
| Méthode et route | Accès | Rôle |
|---|---|---|
| `GET /api/auth/csrf` | public | renvoie le token CSRF (et pose le cookie `XSRF-TOKEN`) |
| `POST /api/auth/register` | public + CSRF | `{ username, email, password, acceptTerms }` → 201 |
| `POST /api/auth/login` | public + CSRF | `{ email, password }` → 200 + cookie `access_token` |
| `POST /api/auth/logout` | public + CSRF | efface le cookie (`Max-Age=0`) → 204 |
| `GET /api/me` | connecté | `{ username, email, role, createdAt }` |
| `GET /api/games/**` | public | inchangé |
| `/api/admin/**` | rôle ADMIN | aucune route avant l'étape 4, mais la règle et son test existent dès maintenant |
| tout le reste | connecté | refusé par défaut |

### Ce qui est fait, dans l'ordre
- [x] Dépendances, migration V10, entité `User` (+ `token_version`), `UserRepository` (`findByEmail`, `existsByEmail`, `existsByUsernameIgnoreCase`)
- [x] `JWT_SECRET` (et `FRONT_URL` pour CORS) dans `.env.example`, avec la commande pour générer une clé : `openssl rand -base64 32` ; vérification de la longueur au démarrage
- [x] `application-dev.properties` : `gamebase.auth.cookie-secure=false` (développement en http)
- [x] `config/SecurityConfig` :
  - session `STATELESS` (aucune session serveur, tout est dans le token) ;
  - règles d'accès du tableau ci-dessus, refus par défaut ;
  - CSRF avec `csrf.spa()` : token dans un cookie `XSRF-TOKEN` lisible par le front, renvoyé dans l'en-tête `X-XSRF-TOKEN` à chaque `POST`, `PUT`, `DELETE` ;
  - **piège trouvé** : le support JWT de Spring Security désactive le CSRF pour toute requête qui contient un token (il suppose un en-tête `Authorization`). Avec un cookie, c'est faux : la règle standard est remise par un post-processeur du filtre CSRF, et un test le prouve (403 avec, 405 sans) ;
  - lecture du token dans le cookie `access_token` (`BearerTokenResolver`) au lieu de l'en-tête `Authorization` ;
  - CORS limité à `FRONT_URL` ;
  - réponses 401 et 403 au format ProblemDetail, comme les autres erreurs.
- [x] `JwtService` : création du token (`NimbusJwtEncoder`, en-tête HS256) et décodeur (`NimbusJwtDecoder.withSecretKey(…).macAlgorithm(HS256)`), qui vérifie signature et expiration
- [x] Vérification de `token_version` : à chaque requête connectée, l'utilisateur est relu en base ; s'il n'existe plus ou si sa version ne correspond pas à `ver`, 401. C'est une requête de plus par appel connecté : c'est le prix de l'invalidation immédiate, acceptable pour ce site
- [x] `AuthService` : inscription, connexion, utilisateur courant
- [x] `LoginAttemptService` : limite des échecs
- [x] Erreurs de validation (400) avec le champ en cause : `{ "errors": { "password": "…" } }`
- [x] Tests, `securite.md`, `journal.md`

### Points de conception à expliquer au jury
- **Piège du token expiré sur une page publique.** Si le navigateur envoie un cookie expiré, Spring Security répond 401, **même sur une route publique** comme `GET /api/games`. Le site entier serait cassé jusqu'à la suppression du cookie. Le `BearerTokenResolver` ignore donc le cookie sur les routes publiques.
- **Énumération à la connexion** : toujours le même message, « Invalid email or password », que l'email existe ou non. Et le même temps de réponse : si l'email est inconnu, le service calcule quand même un BCrypt sur un hash factice. Sinon, la réponse rapide (pas de BCrypt) trahirait un email inconnu.
- **Énumération à l'inscription** : sans envoi d'email, c'est un compromis. Proposition :
  - email déjà utilisé : la réponse est **la même** que pour une inscription réussie (201, « Account created. You can now log in. »), mais rien n'est créé, et le BCrypt est calculé quand même (même temps de réponse) ;
  - l'inscription ne connecte pas automatiquement : sinon la présence du cookie trahirait le cas ;
  - limite connue : la personne qui avait oublié son compte ne sait pas pourquoi la connexion échoue. Quand l'envoi d'emails arrivera, on lui enverra « Vous avez déjà un compte ».
  - Le pseudo, lui, est public (affiché sur le site) : « Username already taken » (409) ne révèle rien de secret.
- **Limite des tentatives** (`LoginAttemptService`, une `ConcurrentHashMap` en mémoire) :
  - par email : 5 échecs en 15 minutes → connexion refusée pendant 15 minutes (429, « Too many attempts. Try again later. »), même avec le bon mot de passe ;
  - par adresse IP : 20 échecs en 15 minutes, contre un attaquant qui essaie beaucoup d'emails ;
  - la clé est l'email tapé, pas le compte : un email inconnu est bloqué de la même façon, donc le blocage ne révèle pas si le compte existe ;
  - blocage **temporaire** et pas définitif : sinon n'importe qui pourrait bloquer le compte d'un autre (déni de service), un risque que la CNIL demande de prendre en compte ;
  - une connexion réussie remet le compteur de l'email à zéro ;
  - **mémoire bornée** : les entrées expirées sont supprimées toutes les 5 minutes (`@Scheduled`), et la `Map` a une taille maximale (10 000 entrées). Si elle est pleine même après nettoyage, les connexions sont refusées (429) jusqu'à ce que des entrées expirent (15 minutes au plus) : on préfère refuser plutôt que de désactiver la protection. Pour la remplir, il faut environ 500 adresses IP différentes, puisque chaque IP est bloquée après 20 échecs ;
  - **IP = `request.getRemoteAddr()` seulement**, jamais l'en-tête `X-Forwarded-For` : n'importe quel client peut écrire cet en-tête, et changer de valeur à chaque essai pour échapper à la limite. Il n'aura de sens que derrière un proxy de confiance (étape 5) ;
  - le service reçoit une `Clock` (horloge) : les tests avancent le temps sans attendre 15 minutes ;
  - limites : compteurs perdus au redémarrage, valables pour une seule instance du back.
- **Déconnexion** : le cookie est effacé. Un token copié avant la déconnexion resterait valable jusqu'à son expiration ; pour tout couper, il suffit d'augmenter `token_version` (c'est ce que font le changement de mot de passe et la suppression du compte).
- **Cookie mort** : quand le back refuse un token (expiré, modifié, version dépassée), la réponse 401 efface aussi le cookie, pour que le navigateur arrête de l'envoyer.
- **Journalisation** : les échecs de connexion et les blocages sont écrits dans les logs (email et IP, jamais le mot de passe), pour pouvoir repérer une attaque.

### Tests (3a)
- Unitaires (Mockito) :
  - `AuthService` : email mis en minuscules, mot de passe hashé et jamais enregistré en clair, email déjà utilisé → même réponse et rien d'enregistré, pseudo pris → 409, mauvais mot de passe et email inconnu → même exception et même message, BCrypt calculé dans les deux cas ;
  - `LoginAttemptService` : blocage au 5ᵉ échec, déblocage après 15 minutes (horloge simulée), remise à zéro après succès, limite par IP, nettoyage des entrées expirées, refus quand la `Map` est pleine ;
  - `@ValidPassword` : 11 caractères refusés, 12 acceptés, accents et emojis comptés en caractères pour le minimum et en octets pour le maximum (72 octets acceptés, 73 refusés) ;
  - `JwtService` : le token contient exactement `sub`, `role`, `ver`, `iat`, `exp`, et pas l'email.
- Sécurité (`@SpringBootTest` + `@AutoConfigureMockMvc`, vraies bases Docker) :
  - `GET /api/me` sans cookie → **401** ;
  - `POST /api/auth/login` sans token CSRF → **403** ;
  - bonne connexion → 200, cookie `HttpOnly`, `SameSite=Strict`, `Path=/` ; aucun mot de passe ni hash dans les réponses ;
  - mauvais mot de passe → 401 avec le message générique ;
  - 6ᵉ tentative → **429** ;
  - token **expiré** → 401 ; token **modifié** (rôle changé sans resigner) → 401 ; token signé avec une **autre clé** ou un **autre algorithme** (`none`) → 401 ; `token_version` dépassée → 401 ;
  - utilisateur USER sur `/api/admin/…` → **403** ;
  - `GET /api/games` sans cookie **et** avec un cookie expiré → 200 ;
  - validation : mot de passe de 11 caractères, email invalide, conditions non acceptées → 400 avec le champ.

### OWASP (3a)
| Mesure | Faille |
|---|---|
| BCrypt avec sel, règle de 12 caractères | A02 Cryptographic Failures, A07 Identification and Authentication Failures |
| Clé HS256 de 256 bits dans `.env`, algorithme imposé, vérification au démarrage | A02 Cryptographic Failures, A08 Software and Data Integrity Failures (token falsifié) |
| Token dans un cookie `HttpOnly` | A03 Injection (limite l'effet d'une faille XSS : le script ne peut pas lire le token) |
| CSRF actif + `SameSite=Strict` | A01 Broken Access Control (CSRF, CWE-352) |
| Refus par défaut, rôle ADMIN pour `/api/admin/**` | A01 Broken Access Control |
| Limite des tentatives | A07 (force brute, CWE-307) |
| Messages et temps de réponse identiques | A07 (énumération des comptes, CWE-204) |
| `token_version` vérifiée à chaque requête, cookie supprimé à la déconnexion | A07 (session non invalidée, CWE-613) |
| IP lue avec `getRemoteAddr()`, jamais `X-Forwarded-For` ; `Map` bornée | A07 (contournement de la limite), A04 Insecure Design (épuisement de la mémoire, CWE-770) |
| Pas d'email dans le token | A02 / A04 Insecure Design (exposition de données) |
| CORS limité à `FRONT_URL`, `Secure` en production, en-têtes de sécurité par défaut | A05 Security Misconfiguration |
| Échecs de connexion dans les logs, sans mot de passe | A09 Security Logging and Monitoring Failures |

## Sous-étape 3b : front

- [x] `api/client.js` : `sendJson(method, path, body)` à côté de `getJson`. Avant un envoi, il lit le cookie `XSRF-TOKEN` (et appelle `GET /api/auth/csrf` s'il n'existe pas encore), puis l'envoie dans `X-XSRF-TOKEN`. Les erreurs de champ (400) arrivent dans `ApiError.errors`
- [x] `api/userContext.js` + `components/UserProvider.jsx`, sur le modèle de `GamesProvider` : `GET /api/me` une fois au chargement du site ; 401 → `user = null` (visiteur, ce n'est pas une erreur). Il fournit `{ user, loading, login, logout, register }`. Le front ne voit jamais le token : il sait seulement qui est connecté
- [x] `LoginPage` branchée (case « Remember me » retirée, « At least 12 characters ») : champs contrôlés, mêmes règles qu'au back (vérifiées aussi côté serveur), message d'erreur sous le champ (`aria-describedby`, `aria-invalid`), message général annoncé (`role="alert"`), bouton désactivé pendant l'envoi. Après connexion : retour à la page d'où l'on venait, sinon `/account`. Après inscription : onglet « Log in » avec le message « Account created ». Déjà connecté sur `/login` → redirection vers `/account`
- [x] `HeaderIcons` : connecté, l'icône compte est **orange** (`--color-accent`) et mène à `/account`, avec le pseudo dans `title` et `aria-label="My account (pseudo)"`
- [x] `RequireAuth` : une page réservée redirige vers `/login` si personne n'est connecté. C'est seulement du confort : la vraie protection est le 401 du back
- [x] Tests : formulaire envoyé avec le bon corps et l'en-tête CSRF, erreurs de champ affichées, message générique, redirections, un seul appel à `/api/me`, icône du compte connecté, `RequireAuth`
- [x] Vérification de bout en bout : inscription, connexion, rechargement de la page (toujours connecté), déconnexion ; dans l'onglet Application du navigateur, le cookie est `HttpOnly` et rien n'est dans le `localStorage`

- [x] **Ajouté en 3b** : une première version de la page `/account` (pseudo, email, date d'inscription, « Log out »), parce que la connexion y mène et que la déconnexion doit être testable. Elle sera complétée en 3c (favoris) et 3d (mot de passe, suppression)
- [x] `UserProvider` placé dans `App`, autour d'`AppRoutes`, et pas dedans comme `GamesProvider` : les tests des pages affichent `AppRoutes` seul et voient un visiteur (valeur par défaut du contexte), sans appel `/api/me` à simuler dans les 16 fichiers de tests existants
- [x] Messages d'erreur (pas dans la maquette) : rouge doux `--color-error: #F07A7A` (contraste 7,2:1), distinct de l'orange du focus ; `aria-invalid="true"` sur chaque champ en erreur, testé
**OWASP (3b)** : A07 et A03 (rien de secret lisible par JavaScript : ni token ni données dans le `localStorage`), A01 (en-tête CSRF ; la protection des pages côté front n'est qu'un confort, le back reste seul juge).

## Sous-étape 3c : favoris

- [x] API, toutes réservées aux connectés :
  - `GET /api/me/favorites` : les fiches en favori, avec jeu, catégorie, nom, image (pour réutiliser `EntryCard`) ;
  - `PUT /api/me/favorites/{game}/{category}/{slug}` : ajoute (204, et rien ne change si le favori existe déjà) ;
  - `DELETE /api/me/favorites/{game}/{category}/{slug}` : retire (204).
- [x] **L'utilisateur vient toujours du token, jamais de l'URL ni du corps** : il n'existe pas de route `/api/users/{id}/favorites`. Impossible de lire ou modifier les favoris d'un autre
- [x] Slugs validés comme les routes existantes (`SlugRules`) ; fiche inconnue → 404
- [x] Une seule requête pour la liste (pas de N+1), testée avec Mockito
- [x] `GET /api/games/{game}/{category}/{slug}` reste public ; l'état « en favori » est demandé à part, pour que la fiche ne dépende pas de la connexion
- [x] Front : bouton favori sous le titre de `EntryHero`, dans le style de `TagBadge`, avec `aria-pressed` (en favori ou non) ; un visiteur qui clique est envoyé vers `/login`. Puis page « My favorites » (`/account/favorites`) avec `EntryCard` groupées par jeu puis catégorie, message vide avec lien vers les jeux
- [x] Tests : service (ajout deux fois = un seul favori, retrait, fiche inconnue), sécurité (401 sans connexion, 403 sans CSRF), front (bouton, page, liste vide)

- [x] Ajouté : `GET /api/me/favorites/{game}/{category}/{slug}` → `{ "favorite": true|false }`, l'état de départ du bouton
- [x] Une seule requête pour la liste : `@Query` JPQL avec `JOIN FETCH` (fiche, catégorie, jeu) ; tri par jeu, catégorie (position), rareté puis nom
- [x] `EntryService.findEntry` (public) : même recherche et mêmes messages 404 pour la fiche et pour les favoris
- [x] Le bouton ne change d'état qu'après la réponse du back ; son nom reste « Favorite » dans les deux états (seul `aria-pressed` change)
- [x] `.entry-grid` et `.empty-state` déplacés de `CategoryPage.css` vers `global.css` (pages chargées à la demande)
- [x] Vérification de bout en bout dans le navigateur (erreurs en rouge, ajout et retrait, page « My favorites », 403 sans CSRF)
**OWASP (3c)** : A01 Broken Access Control (accès aux données d'un autre utilisateur, IDOR, CWE-639), A03 Injection (slugs validés, requêtes Spring Data).

## Sous-étape 3d : espace compte et RGPD

- [x] Page « My account » (`/account`) : pseudo, email, date de création, lien vers les favoris, déconnexion
- [x] Changer de mot de passe : `PUT /api/me/password { currentPassword, newPassword }`. Le mot de passe actuel est obligatoire (un ordinateur resté ouvert ne suffit pas), la même règle de 12 caractères s'applique, `token_version` augmente (les autres appareils sont déconnectés) et un nouveau cookie est posé pour l'appareil actuel. Le mot de passe actuel compte dans la limite des tentatives
- [x] Supprimer son compte : `DELETE /api/me { password }`, avec confirmation dans l'interface. Les favoris partent avec (`ON DELETE CASCADE`), le cookie est effacé, la ligne est réellement supprimée (pas seulement désactivée)
- [x] Pages « Terms » (`/terms`), « Privacy Policy » (`/privacy`) et « Legal notice » (`/legal`, mentions légales) dans `SiteLayout`, avec les styles de titres existants. Les textes « Terms » et « Privacy Policy » du login et du footer deviennent des liens, et le footer reçoit un lien « Legal notice »
- [x] Textes : je propose une base, tu la complètes (noms, adresses, contact) → les `[À COMPLÉTER]` sont tous dans `frontend/src/legalInfo.js`
- [x] Contenu de la page Privacy : responsable du traitement, données collectées (email, pseudo, mot de passe hashé, favoris, date de création), finalité, base légale (exécution du contrat d'utilisation), durée de conservation, droits (accès, rectification, effacement, portabilité) et comment les exercer, droit de réclamation auprès de la CNIL. **Cookies** : seulement deux, `access_token` (connexion) et `XSRF-TOKEN` (protection CSRF). Ils sont **strictement nécessaires** au service demandé par l'utilisateur, donc **exemptés de consentement** (article 82 de la loi Informatique et Libertés, lignes directrices de la CNIL sur les cookies) : pas de bandeau
- [x] Contenu de la page Legal notice (**obligatoire en France**, loi LCEN du 21 juin 2004, article 6) : éditeur du site (nom, adresse ou mention d'un particulier, contact), directeur de la publication, **hébergeur** (nom, adresse, téléphone)
- [x] `acceptTerms` est vérifié côté serveur à l'inscription (`@AssertTrue`, fait dès la 3a)
- [x] Tests : changement de mot de passe (ancien mot de passe faux, ancien token refusé après changement), suppression (token refusé ensuite, favoris supprimés), 401 sans connexion, pages Terms, Privacy et Legal notice

- [x] Mot de passe actuel faux → **400** avec le champ en cause (`{ "errors": { "currentPassword": "incorrect password" } }`), pas 401 : l'utilisateur est bien connecté, c'est la saisie qui est fausse, et le front affiche l'erreur sous le champ comme les autres
- [x] Suppression en deux temps dans l'interface : « Delete my account » (`aria-expanded`) ouvre un formulaire qui redemande le mot de passe ; « Cancel » le referme et rend le focus au bouton
- [x] Styles communs des formulaires (`.form`, `.form-submit`, `.form-message`, `.form-notice`) déplacés de `LoginPage.css` vers `FormField.css`, et `formErrorState` dans `formErrors.js` : la page du compte s'en sert aussi
- [x] Liens légaux dans la colonne « Gamebase » du footer (pas de nouvelle colonne : pas de maquette)
- [x] Vérification de bout en bout dans le navigateur (changement de mot de passe, autres appareils déconnectés, 403 sans CSRF, suppression avec ses favoris, 0 en base, pages légales)
- [x] Correction après vérification : sous 640px, le tableau des cookies de la page Privacy devient une carte par cookie (nom de la colonne devant chaque valeur, `data-label` et `::before`), au lieu de défiler horizontalement. La balise `<table>` est gardée

**OWASP et RGPD (3d)** : A07 (mot de passe actuel exigé, sessions coupées par `token_version`), A01 (on ne modifie que son propre compte) ; RGPD : information des personnes (art. 13), droit d'accès (art. 15, page compte), droit à l'effacement (art. 17, suppression réelle), minimisation (art. 5 : email, pseudo et favoris seulement) ; cookies strictement nécessaires sans consentement (CNIL) ; mentions légales (LCEN).

## Décisions validées (questions du premier plan)
1. « Remember me » retiré, token de 7 jours révocable par `token_version`.
2. Icône du compte connecté en orange.
3. Bouton favori sous le titre des fiches, avec `aria-pressed`.
4. Textes juridiques : une base proposée, complétée par moi.
5. Inscription avec un email déjà utilisé : réponse identique à une inscription réussie, pas de connexion automatique.

## À faire avant la mise en ligne
- [ ] Remplir `frontend/src/legalInfo.js` au moment du déploiement (étape 5) : nom de l'éditeur, adresse (ou mention d'un particulier, LCEN art. 6 III 2), email de contact, directeur de la publication, nom, adresse et téléphone de l'hébergeur, pays des serveurs, durée de conservation des logs, date de mise en ligne des textes. Tant qu'ils ne sont pas remplis, les pages légales affichent `[À COMPLÉTER]`

## Plus tard (hors étape 3)
- **Connexion Discord** (OAuth2) : demandera la dépendance `spring-boot-starter-security-oauth2-client`. `users.discord_id` et la contrainte `chk_users_login_method` sont déjà prêts. Bouton Discord désactivé jusque-là.
- **Envoi d'emails** : confirmation de l'adresse, mot de passe oublié (lien à usage unique et de courte durée), email « vous avez déjà un compte » à l'inscription.
- **Liste de mots de passe connus** refusés à l'inscription (la recommandation CNIL de 2022 en parle).
- **Renouvellement glissant** du token (un nouveau token quand l'ancien approche des 7 jours), si la reconnexion chaque semaine gêne.
- **Limite des tentatives partagée** (Redis ou base) si le back tourne un jour sur plusieurs instances.
- **Étape 5, proxy** : derrière un reverse proxy (Nginx…), `getRemoteAddr()` donnera l'IP du proxy, et tout le monde partagerait la même limite. Il faudra alors lire `X-Forwarded-For` **seulement si la requête vient du proxy de confiance** (`server.forward-headers-strategy` et la liste des proxys autorisés), jamais avant.
- **Comptes ADMIN** (étape 4) : renouvellement du mot de passe conseillé par la CNIL pour les comptes à privilèges, et peut-être une double authentification.
- Limite aussi sur l'inscription, si des créations de comptes en masse apparaissent.

## Règles pour chaque sous-étape
- Explication avant de coder, petites étapes, code commenté en français.
- Tests livrés avec la fonctionnalité, dont au moins un test d'accès refusé.
- Une ligne dans `securite.md` par protection ajoutée, avec sa référence OWASP.
- Résumé dans `journal.md` à la fin de chaque sous-étape.
- Vérification de bout en bout dans le navigateur (front et back lancés par moi).
