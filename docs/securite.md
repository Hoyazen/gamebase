# Sécurité

Chaque ligne indique ce qui est fait et contre quelle faille (référence OWASP Top 10 2021).

| Mesure | Faille visée |
|---|---|
| Les mots de passe des bases sont dans `.env`, qui est exclu de Git par `.gitignore`. Seul `.env.example`, sans vrais secrets, est commité. | A05 Security Misconfiguration et A07 Identification and Authentication Failures (identifiants écrits en dur, CWE-798) |
| Les ports PostgreSQL et MongoDB ne sont ouverts que sur `127.0.0.1` dans `docker-compose.yml`, donc les bases ne sont pas joignables depuis le réseau. | A05 Security Misconfiguration |
| Les requêtes passent uniquement par Spring Data (méthodes dérivées des noms) : les valeurs sont envoyées comme paramètres, jamais collées dans le SQL. | A03 Injection |
| Les slugs reçus dans l'URL sont validés côté serveur (`@Pattern` : minuscules, chiffres, tirets ; `@Size(max = 100)`). Une valeur invalide est refusée avec une erreur 400 avant d'arriver au service. | A03 Injection |
| L'API renvoie des DTO, jamais les entités : seuls les champs choisis sont envoyés (pas d'id technique, et plus tard jamais de `password_hash`). | A01 Broken Access Control (exposition de données) |
| Les erreurs sont renvoyées au format ProblemDetail avec un message fonctionnel, sans trace technique (pas de stack trace ni de détail SQL). | A05 Security Misconfiguration |
| Les liens vers des sites externes (Discord) s'ouvrent avec `rel="noopener noreferrer"` : la page ouverte ne peut pas prendre le contrôle de l'onglet Gamebase ni savoir d'où vient le visiteur. | Reverse tabnabbing (fiche OWASP), rattaché à A05 Security Misconfiguration |
| Le front n'insère jamais de HTML brut venu de l'API (pas de `dangerouslySetInnerHTML`) : React échappe tout le texte affiché. | A03 Injection (XSS) |
| La police Inter Tight est hébergée par le site (`frontend/public/fonts/`) au lieu d'être chargée depuis Google Fonts. Le navigateur du visiteur ne contacte plus de serveur tiers, donc son **adresse IP n'est plus envoyée à Google** sans son consentement. C'est une exigence du **RGPD** : en janvier 2022, un tribunal allemand (LG München) a condamné un site qui chargeait Google Fonts depuis les serveurs de Google. Le site ne dépend plus non plus d'un fichier externe qui pourrait changer sans qu'on le sache. | RGPD (transfert de données personnelles à un tiers) ; A08 Software and Data Integrity Failures (ressource chargée depuis un tiers) |
| Le jeu d'essai (`DevDataSeeder`) n'existe qu'en profil `dev` (`@Profile("dev")`) : il ne peut pas écrire de données d'essai dans une base de production, ni y écraser des données existantes. | A05 Security Misconfiguration |
| **Étape 3a, comptes (back)** | |
| Mots de passe hashés avec BCrypt (sel aléatoire, `BCryptPasswordEncoder`), jamais enregistrés en clair, jamais renvoyés (le DTO `UserDto` n'a pas de champ mot de passe), jamais dans les logs (`toString()` des requêtes réécrit, messages de validation sans la valeur envoyée). Testé. | A02 Cryptographic Failures, A07 Identification and Authentication Failures |
| Mot de passe d'au moins 12 caractères Unicode, sans règle de composition (recommandation CNIL 2022 : 50 bits d'entropie quand les tentatives sont limitées, la longueur plutôt que la complexité) et d'au plus 72 **octets** UTF-8 (limite de BCrypt). Contrainte `@ValidPassword` vérifiée côté serveur, testée avec des accents et des emojis. | A07 (mots de passe faibles, CWE-521) |
| Emails enregistrés en minuscules (`Locale.ROOT`), vérifié aussi par la base (`chk_users_email_lowercase`) ; pseudos uniques sans tenir compte de la casse (`uq_users_username_lower`) et limités à lettres, chiffres, `-` et `_`. | A07 (doublons et usurpation de compte) |
| JWT signé en HS256 (support JWT de Spring Security, Nimbus) avec une clé d'au moins 256 bits lue dans `.env` (`JWT_SECRET`) ; le back refuse de démarrer si elle manque ou est trop courte. Algorithme **imposé** au décodage : un token `alg: none`, signé avec une autre clé ou modifié est refusé (401). Testé. | A02 Cryptographic Failures, A08 Software and Data Integrity Failures (token falsifié) |
| Le token ne contient que `sub` (id), `role`, `ver` (`token_version`), `iat` et `exp` : jamais l'email, car un JWT se lit sans la clé. Testé. | A04 Insecure Design (exposition de données) |
| Token dans un cookie `HttpOnly` (illisible en JavaScript), `SameSite=Strict`, `Path=/`, `Secure` en production (`gamebase.auth.cookie-secure`, `false` seulement en profil `dev`). | A03 Injection (limite l'effet d'une faille XSS), A05 Security Misconfiguration |
| Protection CSRF de Spring Security active : cookie `XSRF-TOKEN` (`SameSite=Strict`) + en-tête `X-XSRF-TOKEN` sur chaque `POST`, `PUT`, `DELETE`. Le support JWT désactive le CSRF quand une requête contient un token (il suppose un en-tête `Authorization`) : la règle standard est remise dans `SecurityConfig`, et un test le prouve (sans la correction, un `POST` connecté sans token CSRF passait). | A01 Broken Access Control (CSRF, CWE-352) |
| `users.token_version` (et le rôle) comparés à la base à **chaque** requête connectée : un token d'un compte supprimé ou d'une ancienne version est refusé, ce qui permet un token de 7 jours. La déconnexion supprime le cookie, et un 401 supprime aussi un cookie devenu invalide. Testé. | A07 (session non invalidée, CWE-613) |
| Limite des échecs de connexion : 5 par email, 20 par adresse IP, oubliés 15 minutes après le dernier échec ; refus (429) même avec le bon mot de passe ; un email sans compte est bloqué de la même façon. Testé. | A07 (force brute, CWE-307) |
| `Map` des tentatives bornée : nettoyage des entrées expirées toutes les 5 minutes et taille maximale (10 000) ; table pleine = connexions refusées plutôt que protection désactivée. Testé. | A04 Insecure Design (épuisement de la mémoire, CWE-770) |
| Adresse IP lue avec `request.getRemoteAddr()` uniquement, jamais l'en-tête `X-Forwarded-For` qu'un client peut écrire (à revoir derrière un proxy de confiance, étape 5). Testé : changer d'en-tête à chaque essai ne contourne pas la limite. | A07 (contournement de la limite) |
| Même message (« Invalid email or password. ») et même temps de réponse (BCrypt calculé sur un hash factice) que l'email existe ou non ; à l'inscription, même réponse 201 si l'email est déjà utilisé, sans connexion automatique. Testé. | A07 (énumération des comptes, CWE-204) |
| Refus par défaut : toute route qui n'est pas dans la liste publique demande d'être connecté ; `/api/admin/**` réservé au rôle ADMIN (403 pour un USER, 401 pour un visiteur). Testé. | A01 Broken Access Control |
| Un cookie expiré est ignoré sur les routes publiques : il ne peut pas rendre le site inaccessible. Testé. | A05 Security Misconfiguration (disponibilité) |
| CORS limité à l'adresse du front (`FRONT_URL`), avec les cookies autorisés seulement pour elle. | A05 Security Misconfiguration |
| Session `STATELESS` (aucune session serveur) et en-têtes de sécurité par défaut de Spring Security (`X-Content-Type-Options`, `X-Frame-Options`, `Cache-Control`). | A05 Security Misconfiguration |
| Échecs de connexion et blocages écrits dans les logs avec l'email et l'IP, jamais le mot de passe. | A09 Security Logging and Monitoring Failures |
| **Étape 3b, comptes (front)** | |
| Le front ne voit jamais le token : il reste dans le cookie `HttpOnly`, rien n'est écrit dans le `localStorage` ni le `sessionStorage`. Le front sait seulement qui est connecté (réponse de `GET /api/me`). | A03 Injection (une faille XSS ne pourrait pas voler le token), A07 |
| Chaque `POST` du front (`sendJson`, seul endroit qui envoie des données) recopie le cookie `XSRF-TOKEN` dans l'en-tête `X-XSRF-TOKEN`, et demande un token au back s'il n'en a pas encore. Testé. | A01 Broken Access Control (CSRF, CWE-352) |
| Règles des formulaires vérifiées aussi dans le navigateur (12 caractères, 72 octets, pseudo), avec les mêmes messages que le back. C'est un confort : le back les vérifie de nouveau. De même, `RequireAuth` cache une page aux visiteurs, mais c'est le 401 du back qui protège les données. | A04 Insecure Design (ne jamais faire confiance au client) |
| **Pas de redirection ouverte.** Après la connexion, le site revient à la page demandée. Cette adresse est lue dans l'état de navigation de React Router (`state.from`), écrit seulement par notre code (`RequireAuth`), jamais dans un paramètre de l'adresse comme `/login?next=…`. Un lien piégé (`/login?next=https://site-pirate.example`) ne peut donc pas envoyer l'utilisateur, juste après qu'il a tapé son mot de passe, vers un faux site qui imite Gamebase. La valeur doit aussi être un texte, sinon le site va sur `/account`. Testé (`LoginPage.test.jsx`, retour sur la page demandée ; le test échoue si on force la destination). | A01 Broken Access Control (redirection ouverte, CWE-601) |
| Les erreurs 500 ou un back injoignable affichent un message général, sans détail technique. | A05 Security Misconfiguration |
| **Étape 3c, favoris** | |
| L'utilisateur des routes `/api/me/favorites` vient toujours de son token (`CurrentUser.id`), jamais de l'URL ni du corps de la requête : il n'existe pas de route `/api/users/{id}/favorites`. Un utilisateur ne peut ni voir ni modifier les favoris d'un autre. Testé (`FavoriteIntegrationTest` : le `DELETE` d'un autre compte ne touche pas le favori). | A01 Broken Access Control (IDOR, CWE-639) |
| Routes des favoris réservées aux connectés (401), `PUT` et `DELETE` protégés par le token CSRF (403 sans lui). Testé. | A01 Broken Access Control (CSRF, CWE-352) |
| Slugs des routes des favoris validés comme les autres (`SlugRules`, 400 sinon) ; requête de la liste en JPQL avec un paramètre nommé (`:userId`), jamais de valeur collée dans la requête. | A03 Injection |

## Prévu : suite de l'étape 3
Détail dans `plan-etape-3.md`. Chaque ligne passe dans le tableau du haut quand elle est faite et testée.

| Mesure prévue | Sous-étape | Faille visée |
|---|---|---|
| Changement de mot de passe et suppression du compte : mot de passe actuel exigé, `token_version` incrémentée (tous les tokens du compte révoqués) | 3d | A07 Identification and Authentication Failures (CWE-613) |
| Suppression réelle du compte et de ses favoris | 3d | RGPD (droit à l'effacement, article 17) |
| Page Confidentialité : les deux cookies (connexion et CSRF) sont strictement nécessaires, donc exemptés de consentement (CNIL) ; page Mentions légales (éditeur et hébergeur, loi LCEN) | 3d | RGPD (information, article 13), LCEN article 6 |
