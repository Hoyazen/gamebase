# Sécurité

Chaque ligne dit ce qui est fait et contre quelle faille (OWASP Top 10 2021).

| Mesure | Faille visée |
|---|---|
| **Socle** | |
| Mots de passe des bases dans `.env`, exclu de Git. Seul `.env.example`, sans vrai secret, est commité. | A05, A07 (identifiants en dur, CWE-798) |
| Ports PostgreSQL et MongoDB ouverts seulement sur `127.0.0.1` en développement. | A05 Security Misconfiguration |
| Requêtes uniquement via Spring Data : les valeurs partent en paramètres, jamais collées dans le SQL. | A03 Injection |
| Slugs de l'URL validés côté serveur (`@Pattern`, `@Size(max = 100)`), 400 sinon. | A03 Injection |
| L'API renvoie des DTO, jamais les entités : pas d'id technique, jamais de `password_hash`. | A01 (exposition de données) |
| Erreurs au format ProblemDetail, sans stack trace ni détail SQL. | A05 Security Misconfiguration |
| Liens externes avec `rel="noopener noreferrer"`. | Reverse tabnabbing, A05 |
| Pas de `dangerouslySetInnerHTML` : React échappe tout le texte. | A03 Injection (XSS) |
| Police hébergée par le site au lieu de Google Fonts : l'IP des visiteurs n'est plus envoyée à Google (un tribunal allemand a condamné ce cas en 2022), et aucun fichier tiers ne peut changer sans qu'on le sache. | RGPD ; A08 (ressource tierce) |
| Jeu d'essai seulement en profil `dev` : il ne peut pas écrire dans une base de production. | A05 Security Misconfiguration |
| **Comptes (back)** | |
| Mots de passe hashés avec BCrypt, jamais renvoyés (pas de champ dans `UserDto`), jamais dans les logs (`toString()` réécrit, messages sans la valeur). Testé. | A02, A07 |
| Au moins 12 caractères, sans règle de composition (CNIL 2022 : la longueur plutôt que la complexité), au plus 72 octets (limite de BCrypt). `@ValidPassword` testé avec accents et emojis. | A07 (mots de passe faibles, CWE-521) |
| Emails en minuscules (vérifié aussi par `chk_users_email_lowercase`), pseudos uniques sans tenir compte de la casse. | A07 (doublons, usurpation) |
| JWT HS256 avec une clé d'au moins 256 bits lue dans `.env` ; le back refuse de démarrer sans elle. Algorithme imposé : `alg: none`, autre clé ou token modifié → 401. Testé. | A02, A08 (token falsifié) |
| Le token ne contient que `sub`, `role`, `ver`, `iat`, `exp`, jamais l'email (un JWT se lit sans la clé). Testé. | A04 (exposition de données) |
| Token dans un cookie `HttpOnly`, `SameSite=Strict`, `Secure` hors profil `dev`. | A03 (limite l'effet d'une XSS), A05 |
| CSRF actif : cookie `XSRF-TOKEN` + en-tête `X-XSRF-TOKEN` sur chaque écriture. Le support JWT le désactivait, la règle est remise dans `SecurityConfig` et un test le prouve. | A01 (CSRF, CWE-352) |
| `token_version` et rôle comparés à la base à chaque requête : le token d'un compte supprimé ou d'une ancienne version est refusé. Un 401 efface aussi le cookie. Testé. | A07 (session non invalidée, CWE-613) |
| Échecs de connexion limités : 5 par email, 20 par IP, pendant 15 minutes. Refus (429) même avec le bon mot de passe, aussi pour un email sans compte. Testé. | A07 (force brute, CWE-307) |
| Table des tentatives bornée (nettoyage toutes les 5 minutes, 10 000 entrées) ; pleine, elle refuse plutôt que de désactiver la protection. Testé. | A04 (épuisement mémoire, CWE-770) |
| Même message et même temps de réponse que l'email existe ou non ; même 201 à l'inscription si l'email est pris. Testé. | A07 (énumération, CWE-204) |
| Refus par défaut : tout ce qui n'est pas public demande d'être connecté ; `/api/admin/**` réservé à ADMIN (401 visiteur, 403 USER). Testé. | A01 Broken Access Control |
| Un cookie expiré est ignoré sur les routes publiques : il ne bloque pas le site. Testé. | A05 (disponibilité) |
| CORS limité à `FRONT_URL`. | A05 Security Misconfiguration |
| Session `STATELESS` et en-têtes de sécurité par défaut de Spring Security. | A05 Security Misconfiguration |
| Échecs et blocages logués avec email et IP, jamais le mot de passe. | A09 Logging and Monitoring Failures |
| **Comptes (front)** | |
| Le front ne voit jamais le token : rien dans le `localStorage` ni le `sessionStorage`. | A03 (une XSS ne peut pas voler le token), A07 |
| `sendJson`, seul point d'envoi, recopie le token CSRF dans l'en-tête. Testé. | A01 (CSRF, CWE-352) |
| Règles des formulaires vérifiées aussi dans le navigateur, mais c'est un confort : le back revérifie, et c'est son 401 qui protège les données. | A04 (ne pas faire confiance au client) |
| Pas de redirection ouverte : la page de retour après connexion vient de `state.from`, écrit par notre code, jamais d'un paramètre d'URL. Testé. | A01 (redirection ouverte, CWE-601) |
| Erreur 500 ou back injoignable : message général, sans détail technique. | A05 Security Misconfiguration |
| **Favoris** | |
| Pas d'IDOR : l'utilisateur vient toujours du token, jamais de l'URL. Testé entre deux comptes : aucun ne voit ni ne modifie les favoris de l'autre. | A01 (IDOR, CWE-639) |
| Routes réservées aux connectés (401), écritures protégées par CSRF (403). Testé. | A01 (CSRF, CWE-352) |
| Slugs validés, requête JPQL avec paramètre nommé. | A03 Injection |
| **Espace compte et RGPD** | |
| Changer de mot de passe ou supprimer son compte demande le mot de passe actuel : un cookie volé ou un ordinateur resté ouvert ne suffit pas. Testé. | A07 (CWE-620) |
| Ce mot de passe compte dans la même limite que la connexion. Testé. | A07 (force brute, CWE-307) |
| Changer de mot de passe déconnecte tous les autres appareils ; celui-ci reçoit un nouveau cookie. Testé. | A07 (CWE-613) |
| Pas d'id dans l'URL : on n'agit que sur son propre compte. Connecté et CSRF obligatoires. Testé. | A01 (IDOR CWE-639, CSRF CWE-352) |
| Mot de passe dans le corps, même pour `DELETE`, jamais dans l'URL (qui finit dans les logs). `toString()` des DTO réécrit. Testé. | A04 (CWE-598), A09 |
| Suppression réelle : ligne effacée, favoris en cascade, cookie effacé, ancien token refusé. Le log ne garde que l'id. Testé. | RGPD (effacement, art. 17) ; A07 |
| « My account » affiche toutes les données du compte, qui n'en contient pas d'autres. | RGPD (accès art. 15, minimisation art. 5) |
| Case « I agree to the Terms » vérifiée côté serveur (`@AssertTrue`). Testé. | A04 (ne pas faire confiance au client) |
| Page Privacy Policy : responsable, données, finalités, bases légales, durées, droits, CNIL. Elle décrit ce que fait vraiment le code. | RGPD (information, art. 13) |
| Deux cookies seulement, strictement nécessaires : pas de bandeau de consentement. Listés dans la Privacy Policy. Testé. | Loi Informatique et Libertés art. 82 ; CNIL cookies 2020 |
| Page Legal notice (éditeur, directeur de la publication, hébergeur), liée depuis toutes les pages. Valeurs dans `legalInfo.js`. | LCEN 2004, art. 6 |
| **Accès admin** | |
| Aucune route ne donne le rôle ADMIN. Il est donné à la main par `promote-admin.sql`, avec l'email en variable `psql` (jamais collé dans le SQL). Testé sur la vraie base. | A01, A04 (élévation de privilèges) ; A03 |
| Le script augmente `token_version` : l'ancien token est refusé tout de suite, à la promotion comme au retrait. Testé. | A07 (CWE-613) |
| Compte admin dédié, distinct du compte personnel (`docs/admin.md`, CNIL). | A07 ; CNIL |
| Chaque refus sur `/api/admin/**` est logué (code, méthode, URL encodée, id, IP), jamais l'email ni le token. L'URL encodée empêche d'ajouter de fausses lignes. Testé. | A09 (CWE-778, CWE-117) |
| Front : un non-admin voit la 404 sur `/admin`, sans lien vers l'admin. Le code admin n'est chargé que par un ADMIN. La protection reste le 403 du back. | A01 (ne pas signaler une zone sensible) |
| **Écriture des fiches** | |
| Routes admin réservées à ADMIN, écritures avec CSRF. Testé pour chaque route : 401, 403, 403 sans CSRF, rien d'écrit. | A01 (CWE-285, CSRF CWE-352) |
| Pas de mass assignment : les DTO d'écriture n'ont que les champs modifiables. Jeu, catégorie et slug viennent de l'URL. Testé. | A01, A04 (CWE-915) |
| Tous les champs validés côté serveur. Image limitée à `/images/<jeu>/<dossier>/<nom>.webp` : pas d'URL externe, de `javascript:`, de SVG ni de `../`. Testé. | A03 (XSS stockée) ; A08 |
| `@ValidEntryData` sur `data` : clés sans `$` ni `.` (opérateurs MongoDB), images vérifiées, nombres sur 64 bits. Testé. | A03 (injection NoSQL, CWE-943) |
| Une clé refusée n'est jamais recopiée dans le message : Bean Validation interprète `{…}` et `${…}`. Testé avec `${1+1}{evil}`. | A03 (CWE-917) |
| `data` limité en taille (~100 000 caractères) et profondeur (10 niveaux). | A04 (CWE-400, CWE-770) |
| Verrou optimiste : si la fiche a changé depuis l'ouverture, 409 et rien n'est écrit. Testé. | A04 (lost update, CWE-362) |
| Cohérence des deux bases : PostgreSQL d'abord, MongoDB ensuite, compensation si PostgreSQL annule ; suppression MongoDB après le commit. Testé sur les vraies bases. | A08 (intégrité des données) |
| Journal `audit_events` écrit dans la même transaction que la modification : pas de changement sans trace. Il survit à la fiche et au compte. Aucun code ne le modifie. Testé. | A09 (CWE-778) |
| Erreur imprévue → 500 avec un message fixe, le détail seulement dans les logs. Testé. | A05 (CWE-209) |
| **Formulaires admin (front)** | |
| Pages admin derrière `RequireAuth role="ADMIN"` : 404 et aucun appel pour les autres. Testé. | A01 Broken Access Control |
| Écritures via `sendJson` (CSRF). Testé pour `POST`, `PUT`, `DELETE`. | A01 (CSRF, CWE-352) |
| Le formulaire n'envoie que les champs modifiables. Testé (corps exact). | A01, A04 (CWE-915) |
| Aperçu d'image seulement pour un chemin valide : un texte quelconque n'est jamais mis dans `src`. | A03 (XSS) |
| Suppression en deux temps, focus sur « Cancel ». Testé. | A04 (action irréversible) |
| Error boundary autour des fiches : un `data` de forme inattendue n'efface plus la page. Testé. | A04 (disponibilité) ; A05 |
| **Journal et cohérence** | |
| `GET /api/admin/audit` réservé à ADMIN, en lecture seule. Testé. | A01 ; A09 |
| Le journal renvoyé ne contient ni id de compte, ni email, ni contenu. Testé. | A01 ; RGPD (minimisation) |
| 50 événements au plus par requête. | A04 (CWE-400) |
| Purge chaque nuit des événements de plus d'un an (un an calendaire). Le nombre supprimé est logué, même 0. Testé (29 février compris). | RGPD (conservation, art. 5(1)(e)) |
| `GET /api/admin/consistency` liste les documents MongoDB sans fiche et les fiches sans document, sans rien corriger. Testé. | A08 (intégrité des données) |
| Route réservée à ADMIN, en lecture seule. Testé. | A01 Broken Access Control |
| Seules les trois clés sont lues dans les deux bases, jamais `data`. | A04 (CWE-400) |
| Le log d'orphelins ne donne que leur nombre, jamais leurs slugs (texte libre qui pourrait forger des lignes). Testé. | A09 (CWE-117) ; A03 |
| **Tests et CI** | |
| Bases de test séparées et profil `test` imposé par Maven : les tests ne touchent jamais aux données de développement. | A05 (séparation des environnements) |
| Tests, lint et build à chaque push et pull request. | A04 (vérification continue) |
| Workflow en `contents: read`, actions à version fixée, clé JWT générée à chaque exécution. | A08 (chaîne CI/CD) ; A07 (CWE-798) |
| Dependabot : alertes de sécurité et mises à jour mensuelles, chaque PR passe par la CI. | A06 Vulnerable Components |
| `npm audit --omit=dev --audit-level=high` : la CI échoue sur une faille grave. | A06 Vulnerable Components |
| Pas de secret scanning gratuit en dépôt privé : `.env` ignoré et historique vérifié avant la mise en ligne. | A07 (CWE-798) ; A05 |
| **Docker de production** | |
| Seul Caddy publie des ports (80, 443) : Docker ouvre un port publié avant le pare-feu. | A05 Security Misconfiguration |
| Back sous un utilisateur sans droits, image JRE Alpine sans JDK ni sources. Vérifié dans la CI. | A05 (moindre privilège) |
| Comptes de bases à moindre privilège : propriétaire de la seule base gamebase côté PostgreSQL, `readWrite` côté MongoDB. | A05 ; A03 |
| Secrets dans `.env.prod` (`600`, jamais commité) ; Docker refuse de démarrer si l'un manque. | A05 ; A07 (CWE-798) |
| HTTPS automatique (Let's Encrypt), HTTP redirigé, HSTS. | A02 Cryptographic Failures |
| CSP stricte, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, en-tête `Server` retiré. | A03 (XSS) ; A05 ; clickjacking |
| Corps des requêtes `/api` limité à 512 Ko par Caddy. | A04 (CWE-400, CWE-770) |
| `X-Forwarded-For` lu seulement s'il vient de Caddy : la limite de connexion marche par visiteur et un client ne peut pas mentir sur son IP. Testé sur un vrai Tomcat. | A07 (CWE-307) ; A04 ; A09 |
| Cookies `Secure`, `HttpOnly`, `SameSite=Strict` hors `dev`. Testé. | A02 ; A05 |
| Actuator : seul `/actuator/health` (statut seul), jamais transmis par Caddy. Testé. | A05 (CWE-200) |
| **Données de départ et sauvegardes** | |
| Données de départ chargées par le profil `seed`, lancé à la main, qui s'arrête ensuite. Aucun compte par défaut. Testé. | A05 ; A07 |
| Sauvegardes quotidiennes en `600`, écrites en `.part` puis renommées, fichier vide refusé, 14 jours. | A08 ; RGPD (art. 32, art. 5) |
| Restauration avec confirmation, back arrêté, PostgreSQL en une transaction. | A08 ; A04 (action destructrice) |
| Copie hors serveur sur disque chiffré, jamais dans un dossier synchronisé, 14 jours au plus. | RGPD (art. 32) |
| Durées des sauvegardes et des logs annoncées dans la Privacy Policy. Testé. | RGPD (information, art. 13) |
| **Serveur (procédure prête dans `deploiement.md`, pas encore exécutée)** | |
| SSH par clé seulement, `root` interdit, seul `deploy` autorisé. | A07 (force brute SSH) ; A05 |
| Pare-feu `ufw` : seulement 22, 80, 443. | A05 Security Misconfiguration |
| Correctifs Debian quotidiens (`unattended-upgrades`), Docker mis à jour chaque mois. | A06 Vulnerable Components |
| Clé de déploiement GitHub en lecture seule, limitée à ce dépôt. | A08 (chaîne de déploiement) |
| `deploy.sh` : tag existant seulement, pas en root, `.env.prod` en `600`, refus si un fichier a été modifié à la main, sauvegarde avant, journal des déploiements. Testé dans Debian 13. | A08 ; A05 ; A09 |
| Logs du serveur gardés 177 jours au plus, 1 Go maximum. | RGPD (art. 5) ; A09 |
| Historique Git vérifié avant la mise en ligne. | A07 (CWE-798) |
