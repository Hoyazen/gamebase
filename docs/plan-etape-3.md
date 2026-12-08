# Plan de l'étape 3 : comptes utilisateurs

Case cochée = fait, testé et vérifié dans le navigateur.

## Décisions
| Sujet | Décision |
|---|---|
| Authentification | JWT signé par le back avec le support JWT de Spring Security (Nimbus), sans librairie tierce |
| Signature | HS256, clé d'au moins 256 bits dans `.env` (`JWT_SECRET`). Algorithme imposé au décodage ; le back refuse de démarrer si la clé est trop courte |
| Contenu du token | `sub`, `role`, `ver` (`token_version`), `iat`, `exp`. Jamais l'email : un JWT se lit en base64 |
| Stockage | cookie `access_token` `HttpOnly`, `SameSite=Strict`, `Path=/`, `Secure` en production. Jamais le `localStorage` |
| `Secure` | `true` par défaut, `false` seulement en profil `dev` (http) |
| Durée de vie | 7 jours, sans refresh token : acceptable car `token_version` est vérifiée à chaque requête |
| Invalidation | `token_version` augmente au changement de mot de passe et à la suppression du compte |
| Déconnexion | cookie supprimé (`Max-Age=0`) |
| « Remember me » | retiré (écart avec la maquette) : 7 jours dans tous les cas |
| CSRF | actif (le navigateur envoie le cookie tout seul) |
| Mots de passe | BCrypt, 12 caractères minimum, 72 octets maximum, sans règle de composition |
| Emails | en minuscules, vérifié aussi par la base |
| Force brute | limite des échecs, en mémoire |
| Énumération | mêmes messages que l'email existe ou non |
| Plus tard | Discord, emails. Bouton Discord désactivé |
| Design | pas de nouvelle maquette : composants existants |

## Règle du mot de passe (CNIL)
Source : délibération CNIL n° 2022-100 du 21 juillet 2022.
- La CNIL fixe une entropie minimale selon les autres protections : 80 bits pour un mot de passe seul, **50 bits avec une restriction des accès** (limite de tentatives), 13 bits avec un matériel.
- Gamebase limite les tentatives : 50 bits suffisent. Elle conseille la longueur plutôt que la complexité.
- **Règle : 12 caractères minimum, sans obligation de majuscule, chiffre ni caractère spécial.** 12 minuscules ≈ 56 bits.
- Comptés en caractères Unicode (`codePointCount`) : `String.length()` compte un emoji pour 2.
- **Maximum 72 octets UTF-8** : BCrypt n'utilise que les 72 premiers octets (« é » = 2, emoji = 4). Vérifié par `@ValidPassword`, testé avec accents et emojis.
- Pas de renouvellement obligatoire (abandonné par la CNIL pour les comptes classiques).
- BCrypt ajoute un sel aléatoire à chaque hash.
- « At least 8 characters » de la maquette devient « At least 12 characters ».

## Dépendances (back)
Versions fixées par Spring Boot 4.2.0.
| Dépendance | Pourquoi |
|---|---|
| `spring-boot-starter-security` | filtres, règles par route, CSRF, BCrypt, en-têtes |
| `spring-boot-starter-security-oauth2-resource-server` | lecture et vérification des JWT (Nimbus) ; nouveau nom du starter dans Spring Boot 4 |
| `spring-boot-starter-webmvc-test` (test) | MockMvc avec les filtres de sécurité, pour tester 401 et 403 |

`spring-boot-starter-security-test` n'a finalement pas été ajouté : son `csrf()` change le stockage du token pour les tests suivants. Les tests utilisent le vrai mécanisme, comme le front.
**Front : aucune dépendance** (`fetch` envoie les cookies, `document.cookie` lit le token CSRF).

## Migration V10
```sql
ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD CONSTRAINT chk_users_token_version CHECK (token_version >= 0);
-- Le service met l'email en minuscules ; la base le vérifie aussi (défense en profondeur)
ALTER TABLE users ADD CONSTRAINT chk_users_email_lowercase CHECK (email = lower(email));
-- "Bob" et "bob" ne peuvent pas coexister (usurpation d'un pseudo) : unicité sans tenir compte de la casse
CREATE UNIQUE INDEX uq_users_username_lower ON users (lower(username));
```
- `DEFAULT 0` : les lignes existantes restent valides.
- `lower(username)` ne peut pas aller dans un `CONSTRAINT … UNIQUE` : c'est un index unique, préfixé `uq_`.

## 3a : back

### Routes
| Route | Accès | Rôle |
|---|---|---|
| `GET /api/auth/csrf` | public | pose le cookie `XSRF-TOKEN` |
| `POST /api/auth/register` | public + CSRF | → 201 |
| `POST /api/auth/login` | public + CSRF | → 200 + cookie `access_token` |
| `POST /api/auth/logout` | public + CSRF | efface le cookie → 204 |
| `GET /api/me` | connecté | `{ username, email, role, createdAt }` |
| `GET /api/games/**` | public | inchangé |
| `/api/admin/**` | ADMIN | règle et test posés dès maintenant |
| le reste | connecté | refus par défaut |

### Fait
- [x] Dépendances, V10, `User`, `UserRepository`
- [x] `JWT_SECRET` et `FRONT_URL` dans `.env.example` (`openssl rand -base64 32`), longueur vérifiée au démarrage
- [x] `SecurityConfig` : session `STATELESS`, refus par défaut, CSRF `spa()`, token lu dans le cookie, CORS, 401 et 403 en ProblemDetail
- [x] **Piège** : le support JWT désactive le CSRF quand une requête contient un token. Avec un cookie c'est faux : la règle est remise, et un test le prouve
- [x] `JwtService` (encodeur et décodeur HS256)
- [x] `token_version` relue à chaque requête connectée (une requête de plus, prix de l'invalidation immédiate)
- [x] `AuthService`, `LoginAttemptService`, erreurs 400 par champ
- [x] Tests, `securite.md`, `journal.md`

### Points à expliquer au jury
- **Token expiré sur une page publique** : Spring Security répondrait 401 même sur `GET /api/games`, cassant tout le site. Le cookie est donc ignoré sur les routes publiques.
- **Énumération à la connexion** : même message et même temps (BCrypt calculé sur un hash factice si l'email est inconnu).
- **Énumération à l'inscription** : un email déjà pris reçoit la même réponse 201, rien n'est créé, pas de connexion automatique. Limite : la personne ne sait pas pourquoi elle ne peut pas se connecter (un email le dira plus tard). Le pseudo est public : « Username already taken » (409) ne révèle rien.
- **Limite des tentatives** :
  - 5 échecs par email, 20 par IP, pendant 15 minutes ; 429 même avec le bon mot de passe ;
  - clé = l'email tapé : un email inconnu est bloqué pareil ;
  - blocage temporaire, sinon on pourrait bloquer le compte d'un autre ;
  - mémoire bornée : nettoyage toutes les 5 minutes, 10 000 entrées au plus ; pleine, on refuse plutôt que de désactiver la protection ;
  - IP = `getRemoteAddr()` seulement : `X-Forwarded-For` peut être écrit par n'importe quel client ;
  - `Clock` injectée : les tests avancent le temps ;
  - limites : perdue au redémarrage, une seule instance.
- **Déconnexion** : un token copié avant reste valable jusqu'à expiration ; `token_version` permet de tout couper.
- **Cookie mort** : un 401 efface aussi le cookie.
- **Logs** : échecs et blocages avec email et IP, jamais le mot de passe.

### Tests
- Unitaires : `AuthService`, `LoginAttemptService` (horloge simulée), `@ValidPassword` (11 refusé, 12 accepté, 72 octets acceptés, 73 refusés), `JwtService` (pas d'email).
- Sécurité : `/api/me` sans cookie → 401 ; login sans CSRF → 403 ; cookie `HttpOnly`, `Strict` ; aucun hash renvoyé ; 6ᵉ essai → 429 ; token expiré, modifié, autre clé, `alg: none`, ancienne version → 401 ; USER sur `/api/admin` → 403 ; `/api/games` avec cookie expiré → 200 ; validation → 400 avec le champ.

## 3b : front
- [x] `sendJson` : lit `XSRF-TOKEN` (le demande s'il manque) et l'envoie dans `X-XSRF-TOKEN` ; erreurs de champ dans `ApiError.errors`
- [x] `UserProvider` : `GET /api/me` une fois ; 401 = visiteur. Le front ne voit jamais le token
- [x] `LoginPage` branchée : mêmes règles que le back, erreurs sous les champs (`aria-describedby`, `aria-invalid`), message général (`role="alert"`), retour à la page d'origine sinon `/account`
- [x] Icône du compte orange quand on est connecté, avec le pseudo
- [x] `RequireAuth` : confort seulement, le back protège
- [x] Première version de `/account` (pseudo, email, date, déconnexion)
- [x] `UserProvider` autour d'`AppRoutes` : les tests des pages voient un visiteur sans rien simuler
- [x] Erreurs en rouge doux `#F07A7A` (contraste 7,2:1), distinct du focus orange
- [x] Vérifié : cookie `HttpOnly`, rien dans le `localStorage`

## 3c : favoris
- [x] `GET /api/me/favorites`, `PUT` et `DELETE /api/me/favorites/{game}/{category}/{slug}` (204, idempotents), `GET` du même chemin → `{ favorite }`
- [x] Utilisateur toujours lu dans le token : pas de route `/api/users/{id}/favorites`
- [x] Slugs validés, fiche inconnue → 404
- [x] Liste en une requête (`JOIN FETCH`), triée par jeu, catégorie, rareté, nom
- [x] La fiche publique ne dépend pas de la connexion : l'état favori est demandé à part
- [x] Bouton sous le titre (`aria-pressed`, nom fixe « Favorite »), mis à jour seulement après la réponse ; visiteur → `/login`
- [x] Page « My favorites » groupée par jeu puis catégorie
- [x] Tests : ajout deux fois = un favori, 401, 403 sans CSRF, IDOR entre deux comptes

## 3d : espace compte et RGPD
- [x] « My account » : pseudo, email, date, favoris, déconnexion
- [x] `PUT /api/me/password` : mot de passe actuel obligatoire (compté dans la limite), même règle de 12 caractères, autres appareils déconnectés, nouveau cookie pour celui-ci
- [x] Mot de passe actuel faux → 400 sous le champ (pas 401 : la personne est connectée, c'est la saisie qui est fausse)
- [x] `DELETE /api/me { password }` : suppression réelle, favoris en cascade, cookie effacé ; en deux temps dans l'interface
- [x] Pages Terms, Privacy Policy et Legal notice ; liens dans le login et le footer ; valeurs à compléter dans `legalInfo.js`
- [x] Privacy : responsable, données, finalité, base légale (contrat), durées, droits, CNIL. Deux cookies strictement nécessaires : pas de bandeau (art. 82)
- [x] Legal notice obligatoire (LCEN art. 6) : éditeur, directeur de la publication, hébergeur
- [x] `acceptTerms` vérifié côté serveur
- [x] Styles de formulaires et `formErrorState` partagés
- [x] Sous 640px, le tableau des cookies devient une carte par cookie

## Décisions validées
1. « Remember me » retiré, token de 7 jours révocable.
2. Icône du compte connecté en orange.
3. Bouton favori sous le titre, avec `aria-pressed`.
4. Textes juridiques : base proposée, complétée par moi.
5. Email déjà pris : même réponse qu'une inscription réussie.

## Avant la mise en ligne
- [ ] Remplir `frontend/src/legalInfo.js`

## Plus tard
- Connexion Discord (`spring-boot-starter-security-oauth2-client` ; `discord_id` et `chk_users_login_method` sont prêts).
- Emails : confirmation, mot de passe oublié, « vous avez déjà un compte ».
- Liste de mots de passe connus refusés.
- Renouvellement glissant du token si besoin.
- Limite des tentatives partagée (Redis ou base) si plusieurs instances.
- Derrière un proxy : lire `X-Forwarded-For` seulement depuis le proxy de confiance (fait à l'étape 5).
- Comptes ADMIN : renouvellement du mot de passe, peut-être une double authentification.

## Règles pour chaque sous-étape
- Explication avant de coder, petites étapes, code commenté en français.
- Tests avec la fonctionnalité, dont un accès refusé.
- Une ligne dans `securite.md` par protection.
- Résumé dans `journal.md`.
- Vérification dans le navigateur (front et back lancés par moi).
