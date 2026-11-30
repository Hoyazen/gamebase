# Plan de l'étape 5 : intégration continue, Docker de production et mise en ligne

Ce fichier est relu au début de chaque sous-étape. Une case cochée = fait, testé et vérifié.
**Statut : validé** (réponses aux 10 questions plus bas). 5a, 5b, 5d et 5e faites et vérifiées ; **5f : procédure prête, mise en ligne reportée** après l'examen du 14 décembre 2026 (pénurie de VPS). Priorité : **un site fini et en ligne**. La qualité (SonarCloud, couverture) et la documentation du titre viennent **après** la mise en ligne.

## Périmètre
- **Avant la mise en ligne** : 5a (base de tests séparée), 5b (intégration continue, Dependabot), 5d (Docker de production, HTTPS), 5e (données de départ, sauvegardes), 5f (mise en ligne, avec `docs/deploiement.md`).
- **À la fin, après la mise en ligne** : couverture et SonarCloud (ancienne 5c), `docs/plan-de-tests.md`, documentation pour le titre (je fais les diagrammes et le dossier moi-même).
- **Hors étape 5** : connexion Discord, envoi d'emails, traduction, édition des jeux / catégories / tier lists depuis l'admin, supervision avancée, plusieurs serveurs.

## Décisions validées
| Sujet | Décision |
|---|---|
| Hébergement | un **VPS de 4 Go de RAM** chez un hébergeur **européen**, choisi à la 5f |
| Lancement | **Docker Compose** sur le serveur |
| Domaine | `gamebase.me`, déjà à moi |
| Poste de travail | Windows, **Git Bash** |
| Base de tests | conteneurs `postgres-test` et `mongo-test` dans `docker-compose.yml` (pas Testcontainers) |
| Dépôt GitHub | **privé** ; cloné sur le serveur avec une **clé de déploiement en lecture seule** |
| Front et proxy | **un seul conteneur Caddy** |
| Healthcheck | **Actuator**, `health` seulement, jamais transmis par Caddy (dépendance validée au moment de l'ajouter) |
| Comptes des bases | comptes à **moindre privilège** en production |
| Données de départ | profil **`seed`** lancé à la main |
| Déploiement | **script lancé à la main** sur le serveur, à partir d'un **tag** |
| Sauvegardes | chaque nuit, 14 jours sur le serveur, copie chaque semaine sur mon PC (rangement décrit dans `deploiement.md`) |
| Logs | **6 mois au plus**, annoncé dans la Privacy Policy (méthode en partie 4) |

## Ce que j'ai trouvé en relisant le dépôt
- Les tests lancent `application.properties`, qui lit `../.env` : **ils écrivent dans ma base de développement**.
- `spring.datasource.url` et `spring.mongodb.host` contiennent `localhost` en dur : dans Docker, le back doit joindre les bases par leur nom de service.
- `backend/AccountPage.jsx` : **fichier vide commité par erreur** (commit `8e159df`).
- Tags : `etape-3` et `etape-4` existent en local, **`etape-2` n'existe pas**, et seul `etape-4` est sur GitHub.
- `README.md` ne contient que le titre.
- `index.html` ne contient aucun script ni style écrit dans la page : une Content-Security-Policy stricte est possible sans modifier le front.

---

## 1. Environnement de tests séparé

- Dans `docker-compose.yml`, deux services **`postgres-test`** et **`mongo-test`**, avec `profiles: ["test"]` : ils ne démarrent que si on le demande (`docker compose --profile test up -d`). `docker compose up -d` ne lance toujours que les bases de développement.
  - Ports différents, toujours sur `127.0.0.1` : `5433` et `27018`.
  - **Pas de volume, mais `tmpfs`** (données en mémoire) : base vide à chaque démarrage, et plus rapide.
- `backend/src/test/resources/application-test.properties` : adresse, port et identifiants des bases de test (variables `TEST_*` du `.env`, ajoutées à `.env.example`).
- Le profil `test` est **imposé par Maven** (`maven-surefire-plugin`) : `./mvnw test` ne peut plus toucher la base de développement. Si les conteneurs de test ne sont pas lancés, les tests échouent au lieu d'écrire ailleurs.
- En CI, les mêmes ports et variables sont fournis par les conteneurs de service de GitHub Actions.

**Avertissement Mockito « self-attaching »** : Mockito est déclaré comme **agent Java** au lancement des tests (`maven-dependency-plugin`, goal `properties`, qui donne le chemin du jar ; `-javaagent:` dans l'`argLine` de surefire). Ce sont deux plugins déjà gérés par le parent Spring Boot : aucune nouvelle dépendance.

---

## 2. Intégration continue (GitHub Actions) et dépendances

### Ce qui est gratuit pour un dépôt privé d'un compte personnel (GitHub Free)
Vérifié sur la documentation officielle de GitHub le 30/11/2026 :
| Fonction | Disponible ? | Source |
|---|---|---|
| **GitHub Actions** | oui, avec un **crédit de 12 $ par mois** de calcul pour les dépôts privés (environ **2 000 minutes** sur un runner Linux standard à 0,006 $/min), 500 Mo d'artefacts, 10 Go de cache par dépôt. **Sans moyen de paiement enregistré, les jobs sont bloqués** quand le crédit est épuisé (rien n'est facturé). Alertes par email à 90 % et 100 %. | [How use of GitHub Actions is measured](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| **Dependency graph, Dependabot alerts, security updates, version updates** | oui, gratuits pour toutes les offres, dépôts publics et privés (à activer à la main pour un dépôt privé) | [GitHub security features](https://docs.github.com/en/code-security/getting-started/github-security-features) |
| **Secret scanning** (alertes) | **non** : réservé à GitHub Secret Protection (offres Team et Enterprise), ou aux dépôts publics | [GitHub security features](https://docs.github.com/en/code-security/getting-started/github-security-features), [Secret scanning scope](https://docs.github.com/en/code-security/reference/secret-security/secret-scanning-scope) |
| **Push protection** (dépôt, et « push protection for users ») | **non** : celle du dépôt est payante ; celle de l'utilisateur ne protège que les pushs vers des dépôts **publics** | [Push protection for users](https://docs.github.com/en/code-security/how-tos/secure-your-secrets/prevent-future-leaks/push-protection-for-users), [About push protection](https://docs.github.com/en/code-security/concepts/secret-security/about-push-protection) |

**Conséquences pour le plan**
- **Minutes** : un passage de la CI (back + front) prend environ 5 à 8 minutes. 2 000 minutes = environ 250 à 400 passages par mois, largement assez. Pour les économiser : cache Maven et npm, `concurrency` (un nouveau push annule l'analyse en cours de la même branche), **pas de moyen de paiement enregistré** (la CI s'arrête au lieu de coûter).
- **Dependabot** : gardé tel quel. Dependabot consomme des minutes (ses pull requests lancent la CI) : mises à jour **mensuelles et groupées** plutôt qu'hebdomadaires. Les mises à jour de **sécurité**, elles, arrivent dès qu'une faille est publiée.
- **Secret scanning et push protection : pas disponibles.** Ce qui les remplace :
  - ce qui existe déjà : `.env` dans `.gitignore`, aucun secret dans le code, `JWT_SECRET` généré au vol en CI ;
  - **vérification de l'historique avant la mise en ligne** (5f) : recherche des motifs sensibles dans tout l'historique Git (`git log -p` + `grep`), commande dans `deploiement.md` ;
  - **option, à valider plus tard** : l'outil libre **gitleaks** (scanner de secrets) dans la CI. C'est un outil de plus : je le proposerai seulement si tu le veux.
  - Le dépôt étant privé, une fuite resterait limitée aux personnes qui y ont accès : c'est une raison de plus de **ne jamais** le rendre public sans cette vérification.

### Le workflow `.github/workflows/ci.yml`
Lancé **à chaque push et à chaque pull request**.
| Job | Étapes |
|---|---|
| `backend` | conteneurs de service `postgres:17` et `mongo:8` (avec `healthcheck`) ; Java 21 (Temurin) avec cache Maven ; `JWT_SECRET` **généré au vol** (`openssl rand -base64 32`) ; `./mvnw verify` |
| `frontend` | Node LTS avec cache npm ; `npm ci` ; `npm run lint` ; `npm audit --omit=dev --audit-level=high` ; `npm test` ; `npm run build` |

Règles : `permissions: contents: read` (le jeton automatique ne peut rien modifier), actions officielles uniquement à version fixée, `concurrency`. Badge « CI » dans le `README.md`.

### Dependabot (`.github/dependabot.yml`)
`maven` (`/backend`), `npm` (`/frontend`), `github-actions` (`/`), puis `docker` à la 5d. Mensuel, groupé. Chaque pull request passe par la CI avant que je la fusionne.

---

## 3. Docker de production

### Vue d'ensemble
```
Internet ──443/80──► caddy ──/api/*──► backend:8080 ──► postgres:5432
                      │                                 └► mongo:27017
                      └── fichiers du front (dist/)
```
Seul **Caddy** publie des ports (80 et 443). Le back et les bases ne sont joignables que sur le réseau Docker interne.

### Back : `backend/Dockerfile` multi-étapes
1. **Build** : image JDK 21 (Temurin), dépendances Maven dans une couche à part, `./mvnw -DskipTests package` (les tests tournent en CI).
2. **Final** : image **JRE 21 Alpine**, seulement le `.jar`, **utilisateur non-root**, `-XX:MaxRAMPercentage=75`.
- `backend/.dockerignore` : `target/`, `.env`, fichiers d'éditeur.

### Front : `frontend/Dockerfile` multi-étapes, servi par Caddy
1. **Build** : Node Alpine, `npm ci`, `npm run build`.
2. **Final** : image **Caddy**, `dist/` dans `/srv`, et le `Caddyfile`.

### `docker-compose.prod.yml`
| Service | Points clés |
|---|---|
| `postgres` (`postgres:17`) | pas de `ports`, volume, `healthcheck` (`pg_isready`), script d'initialisation du compte de l'application |
| `mongo` (`mongo:8`) | pas de `ports`, volume, `healthcheck` (`ping`), script d'initialisation du compte de l'application |
| `backend` | pas de `ports` ; `depends_on` avec `condition: service_healthy` ; `SPRING_PROFILES_ACTIVE=prod` ; `healthcheck` sur `/actuator/health` ; limite de mémoire |
| `caddy` | `ports: 80, 443, 443/udp` ; volumes des certificats ; démarre quand le back est sain |

- **`restart: unless-stopped`** partout.
- **Secrets** dans un `.env` **sur le serveur seulement** (droits `600`), modèle `.env.prod.example` commité sans valeurs, mots de passe différents du développement.
- **Comptes à moindre privilège** : au premier démarrage, un script crée un rôle PostgreSQL propriétaire de la base gamebase seulement (Flyway peut créer les tables, rien d'autre), et un utilisateur MongoDB `readWrite` sur la base gamebase seulement. Le back n'utilise jamais les comptes super-utilisateurs créés par les images.
- Réseau Docker avec un **sous-réseau fixé** (proxy de confiance, partie 4).
- ⚠️ **Docker contourne le pare-feu `ufw`** : un port publié est ouvert sur Internet même si `ufw` le bloque. Donc **aucun `ports:` sur les bases ni sur le back**. Pour les atteindre : `docker compose exec`.

### Changements dans le back
- `POSTGRES_HOST` et `MONGO_HOST` (fait en 5a).
- `application-prod.properties` : proxy de confiance.
- **Actuator** (`spring-boot-starter-actuator`, **à valider au moment de l'ajouter**) : seul `health` exposé, sans détails ; `/actuator/**` n'est pas transmis par Caddy (seul `/api/*` l'est).

### Vérification avant le serveur
Tout le compose de production est d'abord lancé **sur mon PC**, avec Caddy en `localhost` (certificat local).

---

## 4. HTTPS, en-têtes, proxy de confiance, taille des requêtes, logs

### `frontend/Caddyfile` (principe)
```
gamebase.me {
    encode zstd gzip
    header {
        Strict-Transport-Security "max-age=…"
        Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
        X-Content-Type-Options "nosniff"
        Referrer-Policy "strict-origin-when-cross-origin"
        Permissions-Policy "camera=(), microphone=(), geolocation=()"
        -Server
    }
    handle /api/* {
        request_body { max_size 512KB }
        reverse_proxy backend:8080
    }
    handle {
        root * /srv
        try_files {path} /index.html
        file_server
    }
}
www.gamebase.me {
    redir https://gamebase.me{uri} permanent
}
```
| Réglage | Pourquoi |
|---|---|
| **HTTPS automatique** | certificat Let's Encrypt demandé et renouvelé par Caddy ; HTTP redirigé vers HTTPS |
| **HSTS** | démarrage à `max-age=300` (5 min), puis un an après 24 h sans problème ; pas de `preload` |
| **CSP** | seulement les ressources du site lui-même ; `frame-ancestors 'none'` contre le clickjacking ; testée page par page, console ouverte |
| **nosniff, Referrer-Policy, Permissions-Policy** | type des fichiers respecté, adresse des pages non envoyée aux autres sites, fonctions inutiles désactivées |
| **Compression, cache** | zstd / gzip ; cache long pour `assets/` (noms qui changent à chaque build), pas de cache pour `index.html` |
| **512 Ko sur `/api`** | limite connue de la 4b : refus (413) avant que la requête n'atteigne Java |

On vérifie avec `curl -I` qu'aucun en-tête n'est en double avec ceux de Spring Security.

### Cookie `Secure`
Déjà vrai par défaut, faux seulement en profil `dev`. **Test ajouté** : hors profil `dev`, les cookies ont `Secure` et `SameSite=Strict`. `FRONT_URL=https://gamebase.me` sur le serveur.

### Vraie adresse IP (noté à l'étape 3)
- Caddy écrit `X-Forwarded-For` avec la vraie IP et **remplace** celui envoyé par le client.
- Profil `prod` : `server.forward-headers-strategy=native` et `server.tomcat.remoteip.internal-proxies` réglé sur **le sous-réseau Docker seulement**. `getRemoteAddr()` renvoie alors la vraie IP : le code Java ne change pas.
- Écarté : `framework`, qui croit l'en-tête quelle que soit la provenance.
- Tests sur un vrai Tomcat (`RANDOM_PORT`) : en-tête lu depuis un proxy de confiance, ignoré sinon.

### Logs : 6 mois au plus, garantis
**Le problème** : la rotation par défaut de Docker (`json-file`, `max-size`, `max-file`) se fait **par taille**. Avec peu de visiteurs, 50 Mo de logs peuvent représenter des années : la taille ne garantit aucune durée.

**Méthode proposée : le journal du système (journald), qui supprime par date.**
- Pilote de logs Docker **`journald`** pour les 4 conteneurs : les logs vont dans le journal du système. `docker compose logs` fonctionne toujours.
- Réglages dans `/etc/systemd/journald.conf.d/gamebase.conf` sur le serveur :
  - `Storage=persistent` : les logs survivent à un redémarrage ;
  - `MaxRetentionSec=170day` : journald supprime les fichiers de journal plus anciens que 170 jours ;
  - `MaxFileSec=7day` : un nouveau fichier est commencé chaque semaine. journald supprime des **fichiers entiers** : une ligne peut donc vivre au plus 170 + 7 = **177 jours**, moins de 6 mois (≈ 182 jours) ;
  - `SystemMaxUse=1G` : plafond de taille en plus, pour ne jamais remplir le disque.
- Vérification : `journalctl --disk-usage`, `journalctl -u docker --since …`, et lecture de la date de la plus vieille ligne (`journalctl --output=short-iso | head -1`).
- **Caddy n'écrit pas de journal d'accès** (pas de directive `log`) : pas de liste des pages vues par chaque IP (minimisation, RGPD). Les logs du back gardent seulement ce qui existe déjà (échecs de connexion, refus admin, erreurs).
- Les sauvegardes ne contiennent pas les logs. Le journal d'audit (table `audit_events`) reste à un an, comme déjà annoncé.
- `legalInfo.js` : `LOG_RETENTION = '6 months at most'`.

---

## 5. Données de départ en production
- `@Profile({"dev", "seed"})` sur `DevDataSeeder`. Le profil `seed` démarre l'application **sans serveur web** et l'**arrête** à la fin du chargement.
- Sur le serveur, **à la main** : `docker compose -f docker-compose.prod.yml run --rm -e SPRING_PROFILES_ACTIVE=prod,seed backend`. Jamais dans un script de démarrage.
- Le JSON ne contient **aucun compte**. L'admin est créé par `promote-admin.sql`.
- **Avant** : le vrai classement de la tier list (je le fournis à la 5e).
- Relançable, sans doublon, ne touche pas les fiches modifiées depuis l'admin.

## 6. Sauvegardes et restauration
- `deploy/backup.sh`, chaque nuit par `cron` : `pg_dump -Fc` et `mongodump --archive --gzip` dans les conteneurs ; fichiers datés dans `~/backups/` en `600` ; 14 jours gardés ; `set -euo pipefail` ; une ligne de log par passage.
- **Copie hebdomadaire sur mon PC** (`scp` depuis Git Bash). `deploiement.md` précisera que **cette copie contient des données personnelles** (emails, hashs des mots de passe, pseudos, favoris) : à ranger dans un **dossier protégé**, sur un **disque chiffré (BitLocker)**, **jamais dans un dossier synchronisé avec un cloud** (OneDrive, Google Drive, Dropbox) ; 14 jours gardés là aussi ; suppression des anciennes copies.
- `deploy/restore.sh` : arrêt du back, `pg_restore --clean --if-exists`, `mongorestore --drop`, redémarrage, vérifications (nombres de lignes, une fiche complète, contrôle de cohérence sans orphelin).
- **Testée deux fois** : en 5e sur le compose de production local, puis en 5f avec une vraie sauvegarde du serveur.
- Privacy Policy : un compte supprimé reste au plus 14 jours dans les sauvegardes.

## 7. Sécurisation du serveur
| Mesure | Comment |
|---|---|
| Utilisateur non-root | `deploy` avec `sudo` |
| SSH par clé seulement | clé `ed25519` créée dans Git Bash, **testée dans un deuxième terminal**, puis `PasswordAuthentication no` et `PermitRootLogin no` |
| Pare-feu | `ufw` : `22`, `80`, `443` (et `443/udp`), `22` autorisé avant l'activation |
| Mises à jour automatiques | `unattended-upgrades`, redémarrage la nuit si besoin |
| Docker | dépôt officiel ; être dans le groupe `docker` équivaut à root (accepté pour `deploy`) |
| Clé de déploiement GitHub | clé SSH propre au serveur, ajoutée au dépôt en **lecture seule** (*Settings → Deploy keys*, sans « Allow write access ») : le serveur peut cloner, jamais pousser, et n'a accès qu'à ce dépôt |
| Optionnel | `fail2ban` sur SSH |

## 8. Déploiement
Script `deploy/deploy.sh <tag>` lancé à la main sur le serveur :
1. `git fetch --tags` puis `git checkout <tag>` (clone par la clé de déploiement) ;
2. sauvegarde (`backup.sh`) ;
3. `docker compose -f docker-compose.prod.yml up -d --build` ;
4. attend les healthchecks, affiche `docker compose ps` ;
5. retour arrière : relancer avec le tag précédent (et restaurer si une migration a changé la base).

Écartés : images construites par la CI (plus de notions, plus tard), déploiement automatique (clé du serveur dans GitHub).

## 9. Ce qui reste avant la mise en ligne
- [ ] **`frontend/src/legalInfo.js`** complété (hébergeur connu à la 5f) ; un test vérifie qu'il ne reste aucun `[À COMPLÉTER`.
- [ ] **Vrai classement de la tier list** (5e).
- [ ] **Privacy Policy** : logs 6 mois au plus, sauvegardes 14 jours.
- [ ] Ménage : `backend/AccountPage.jsx`, tags (5a).
- [ ] `README.md` court (présentation, lancer le projet, badge CI) (5b).
- [ ] Compte ADMIN dédié en production.
- Gardé tel quel en V1 : bouton Discord désactivé, « EN » non cliquable, `labels.js`.

---

## Découpage en sous-étapes

### 5a : base de tests séparée et ménage
- [x] `postgres-test` / `mongo-test` (profil Compose `test`, `tmpfs`, ports 5433 / 27018), `application-test.properties`, variables `TEST_*` dans `.env.example`
- [x] Profil `test` imposé par `maven-surefire-plugin` ; agent Mockito (+ `-Xshare:off` pour l'avertissement CDS de la JVM)
- [x] `POSTGRES_HOST` / `MONGO_HOST` avec `localhost` par défaut
- [x] Suppression de `backend/AccountPage.jsx` ; tag `etape-2` (sur `5e967d8`, local)
- [x] Vérification : bases de test arrêtées → les tests échouent vers `localhost:5433` ; lancées → 228 tests au vert, 0 avertissement Mockito ; base de développement **inchangée** (users 3, entries 111, audit 8 avant et après) ; site toujours fonctionnel en dev ; commité, tags `etape-2` et `etape-3` poussés
- **À faire par moi** : ajouter les variables `TEST_*` à mon `.env`, lancer les commandes, pousser les tags

### 5b : intégration continue et Dependabot
- [x] `.github/workflows/ci.yml` (back avec conteneurs de service, front avec lint, `npm audit`, tests, build ; permissions minimales ; `concurrency` ; `timeout-minutes`)
- [x] `.github/dependabot.yml` (maven, npm, github-actions ; mensuel, groupé, versions majeures à part)
- [x] `README.md` court avec le badge
- [x] Vérification : premier push au vert (228 tests back, front vert), badge « CI passing » ; test cassé exprès sur `test-ci-rouge` → frontend rouge, backend vert, branche supprimée ; Dependabot activé (dependency graph, alerts, security updates), aucun moyen de paiement ; commité
- [x] Deux premières pull requests de Dependabot examinées (npm : 4 outils de développement ; Maven 3.9.16 → 3.10.2, qui réécrit `mvnw.cmd` en CRLF → `.gitattributes` en 5d). Pas des mises à jour de sécurité. Fusion conseillée
- **Constaté** : la protection des branches n'existe pas pour un dépôt privé sur un compte gratuit (il faut GitHub Pro) : règle personnelle, ne fusionner qu'avec la CI verte
- **À faire par moi** : pousser ; activer Dependency graph, Dependabot alerts et security updates (*Settings → Code security*) ; ne pas enregistrer de moyen de paiement ; (option) protection de `main`

### 5d : Docker de production, HTTPS et en-têtes (sur mon PC)
- [x] `backend/Dockerfile`, `.dockerignore` ; `frontend/Dockerfile` et `Caddyfile` (adresse et HSTS en variables : `localhost` sur mon PC, `gamebase.me` sur le serveur)
- [x] `docker-compose.prod.yml` (projet `gamebase-prod`, séparé du développement), scripts d'initialisation des comptes des bases (`deploy/initdb/`), `.env.prod.example`, pilote de logs `journald` (`json-file` sur mon PC)
- [x] Profil `prod` (proxy de confiance) ; Actuator `health` (validé)
- [x] Tests : IP derrière un proxy de confiance (vrai Tomcat), en-tête ignoré sinon, cookies `Secure` (et `SameSite` sur un vrai serveur : MockMvc ne l'écrit pas pour le cookie CSRF), `/actuator/health` sans détails, autres points d'Actuator refusés → 235 tests au vert
- [x] CI : job `docker` (build des deux images, back non-root, compose et Caddyfile valides), sur `main` et les pull requests ; Dependabot `docker`
- [x] **Ajouté pendant la 5d** : `.gitattributes` (fins de ligne : la pull request Maven de Dependabot avait réécrit `mvnw.cmd` en CRLF ; les scripts `.sh` doivent rester en LF pour Linux) ; `MONGO_AUTH_DB` (compte MongoDB du back enregistré dans la base gamebase)
- **Précision** : un healthcheck en échec marque le conteneur « unhealthy », mais Docker Compose **ne le redémarre pas** pour autant (`restart: unless-stopped` n'agit que si le processus s'arrête). Il sert à l'ordre de démarrage (`depends_on`) et à l'état affiché par `docker compose ps`. Une alerte sur cet état est dans « Plus tard »
- Image du back : environ 420 Mo affichés par Docker (JRE + application), sans JDK, Maven ni code source
- [x] Vérification locale (pile de production sur mon PC, `https://localhost`) : bases et back `healthy`, seul Caddy publie des ports ; compte, connexion, cookies `Secure` / `HttpOnly` / `Strict`, aucune erreur CSP ; en-têtes présents, sans `Server` ni doublon ; redirection 308 vers HTTPS ; Actuator inaccessible de l'extérieur ; 413 au-delà de 512 Ko ; back en `uid=100(app)` ; `gamebase_app` sans `Superuser` et propriétaire de la base PostgreSQL ; dans MongoDB, `listDatabases` ne montre **que** la base gamebase (pas `admin`, `config`, `local`) et la lecture de `admin.system.users` est refusée (`not authorized`) ; vingt 401 puis 429 avec la vraie IP dans les logs (pas `172.30.0.x`) ; commité, poussé, job `docker` vert
- **Correction** : j'attendais une erreur « not authorized » sur `listDatabases`. En réalité, MongoDB ne refuse pas cette commande : il ne renvoie que les bases sur lesquelles le compte a des droits. La bonne preuve du moindre privilège est donc la liste réduite à gamebase, plus le refus de lire `admin.system.users`
- **À faire par moi** : valider Actuator (fait)

### 5e : données de départ et sauvegardes (sur mon PC)
- [ ] Vrai classement de la tier list (format demandé, en attente)
- [x] Profil `seed` : `DevDataSeeder` en `@Profile({"dev", "seed"})`, sans serveur web, arrêt de l'application après le chargement (`GamebaseApplication`) ; tests `SeedProfileTest` et `ProdProfileTest` (le profil `prod` seul ne charge rien)
- [x] **Trouvé par le test** : sans serveur web, la chaîne de filtres de Spring Security ne pouvait pas être créée et le démarrage échouait (il aurait échoué aussi sur le serveur) → `@ConditionalOnWebApplication` sur `securityFilterChain`
- [x] `deploy/backup.sh` (`.part` puis renommage, `600`, rotation 14 jours, journal), `deploy/restore.sh` (confirmation `RESTAURER`, une transaction PostgreSQL, `--wait`)
- [x] `docs/deploiement.md` commencé : données de départ, sauvegardes, copie sur mon PC (BitLocker, dossier du profil, pas de cloud, 14 jours), restauration et vérifications
- [x] Privacy Policy : sauvegardes 14 jours au plus, logs « 6 months at most » (`LOG_RETENTION`) ; test front
- [x] Vérification (pile de production sur mon PC) : 237 tests back, lint et tests front au vert ; chargement par le profil `seed` (110 fiches, `code=0`), relance sans doublon (mêmes `count`, `min`, `max`) ; sauvegarde (deux fichiers, ligne `OK`) ; `dcp down -v`, restauration annulée par « non » puis réussie par « RESTAURER » ; mêmes nombres (users 1, entries 110, favorites 1, documents MongoDB 21), compte, favori, détail de Cinderella, 0 orphelin ; commité et poussé
- Le vrai classement de la tier list arrivera plus tard : il suffira de modifier `silver-palace.json`, de déployer et de relancer le profil `seed` (la tier list est remplacée à chaque chargement)
- **À faire par moi** : fournir le classement

### 5f : procédure prête, mise en ligne reportée
**Statut** : la mise en ligne est **reportée après l'examen du 14 décembre 2026**, sauf si le VPS-1 d'OVHcloud revient en stock. Pénurie de mémoire vive de 2026 : VPS-1 et VPS-2 sans localisation disponible en Europe le 30/11/2026 (capture : `docs/preuves/vps-non-disponible.png`), autres offres trois à quatre fois plus chères (détails, sources et comparatif OVHcloud / Hetzner / Scaleway : `journal.md`, « 5f : mise en ligne reportée »). Plan B : Scaleway DEV1-M (Paris). Démonstration possible pour l'examen avec la pile de production locale (`https://localhost`).

**Fait sans serveur**
- [x] Serveur prévu : OVHcloud VPS-1 (2 vCores, 4 Go, 40 Go NVMe), Debian 13, France ; domaine et email (`contact@gamebase.me`) chez OVHcloud, DNSSEC activé ; clé SSH `~/.ssh/gamebase_ed25519` créée
- [x] `docs/deploiement.md` complet, avec un avertissement en haut (procédure prête, jamais exécutée) : commande, première connexion, utilisateur `deploy`, SSH par clé seulement (`sshd_config.d/10-gamebase.conf`), `ufw`, `unattended-upgrades` (redémarrage à 4 h 30), Docker (dépôt officiel), journald (170 jours + fichiers d'une semaine = 177 jours au plus), clé de déploiement GitHub en lecture seule, vérification de l'historique Git, `legalInfo.js` et tag `v1.0.0`, `.env.prod` généré sur le serveur, changements exacts de la zone DNS OVH, relevée le 30/11/2026 (modifier `A @` ; supprimer `A www`, `AAAA @`, `AAAA www`, les deux `TXT` de la page d'attente et le `CNAME ftp` ; créer `CNAME www` → `gamebase.me.` et le `CAA` Let's Encrypt, TTL 300 ; ne toucher ni aux `NS`, ni à l'email : `MX`, SPF, `SRV`, `CNAME` `mail` / `smtp` / `pop3` / `imap` / `autoconfig` / `autodiscover` / `ovhmo-selector-1` et `-2`), premier déploiement, `seed`, compte admin, `cron` (2 h 30), vérifications, HSTS un an, mises à jour et retour arrière, entretien mensuel, annexe Scaleway
- [x] `deploy/deploy.sh` : tag obligatoire, refus en root, `.env.prod` en `600`, aucune modification locale, sauvegarde avant déploiement, `build --pull`, `pull --ignore-buildable`, `up --wait`, journal `~/deploy.log`, commande de retour arrière ; tout le script dans `main()` (le `checkout` ne peut pas modifier le script en cours de lecture)
- [x] `deploy.sh` testé dans un conteneur Debian 13 sur une copie jetable du dépôt : 5 refus (sans tag, `644`, modification locale, tag inconnu, root) et un échec volontaire (Docker absent). Deux défauts trouvés et corrigés : message d'échec affiché trois fois (`trap ERR` → `trap EXIT`), puis trap sans effet (variables `local` disparues → variables globales)
- [x] `admin.md` : commande de production (lecture des variables dans le conteneur)
- [x] Journal : « Mise en ligne reportée » (besoin, critères, pénurie avec sources, comparatif, ce qui est prêt, plan B, démonstration)

**Reste à faire, quand un serveur sera loué**
- [ ] `docs/deploiement.md` suivi pas à pas, et corrigé à chaque écart (puis retirer l'avertissement du haut)
- [ ] **Moi** : choisir l'hébergeur, louer le VPS (Debian ou Ubuntu LTS, 4 Go, datacenter dans l'UE)
- [ ] **Moi** : DNS (`A`/`AAAA` vers l'IP, `www`), vérifié avec `nslookup` avant Caddy
- [ ] Sécurisation (partie 7), journald (partie 4), clé de déploiement en lecture seule
- [ ] Vérification de l'historique Git (pas de secret)
- [ ] `legalInfo.js`, Privacy Policy, tag `etape-5`
- [ ] Premier déploiement, données de départ, compte ADMIN dédié
- [ ] `cron` des sauvegardes ; première copie rapatriée et **restaurée** en local
- [ ] HSTS passé à un an après 24 h
- [ ] Vérifications en production : HTTPS, `www`, cookies, en-têtes, ports fermés vus de mon PC, vraie IP dans les logs, CSP, mobile, Lighthouse ; SSL Labs et securityheaders.com (faits par moi)
- **À faire par moi** : hébergeur, DNS, clé SSH, mots de passe du `.env` serveur, informations légales, compte admin

---

## À la fin (après la mise en ligne)
- **Qualité** : JaCoCo (back), `@vitest/coverage-v8` (front), **SonarCloud** gratuit pour un dépôt privé jusqu'à 50 000 lignes et 5 membres ([plans SonarQube Cloud](https://docs.sonarsource.com/sonarqube-cloud/administering-sonarcloud/managing-subscription/subscription-plans)) ; un seul projet pour le back et le front, analysé par la CI, analyse automatique désactivée, jeton `SONAR_TOKEN` dans les secrets GitHub. Ses minutes de CI comptent dans le crédit de 12 $.
- [x] **`docs/plan-de-tests.md`** : stratégie, environnements, unitaires, intégration, sécurité, front, recette manuelle, procédure, résultats (avancé au 30/11/2026, pour le dossier)
- [x] **`docs/dossier/sources.md`** : pour chaque partie du dossier, les fichiers à utiliser ; compétences ; extraits de code avec leurs lignes ; jeu d'essai (création d'une fiche par l'admin)
- **Gel du code le 30/11/2026** (dossier à rendre le 11 décembre, examen le 14) : plus de nouvelle fonctionnalité, seulement des corrections indispensables. Version figée : tag `v1.0.0`.
- **Documentation du titre** : relecture de `deploiement.md`, `admin.md` (production), `securite.md`, bilan de l'étape 5 dans `journal.md`. Les diagrammes et le dossier sont faits par moi avec mes logiciels.
- (option) gitleaks dans la CI.

## Dépendances et outils (validés au moment de les ajouter)
| Où | Quoi | Quand |
|---|---|---|
| Back (plugins déjà gérés par le parent) | `maven-dependency-plugin`, `maven-surefire-plugin` réglés | 5a |
| Back | `spring-boot-starter-actuator` | 5d |
| Images Docker | `eclipse-temurin` 21, `node` LTS Alpine, `caddy` 2 | 5d |
| GitHub | actions officielles, Dependabot | 5b |
| Serveur | Docker Engine, `ufw`, `unattended-upgrades`, journald (déjà dans le système), (option) `fail2ban` | 5f |
| À la fin | `jacoco-maven-plugin`, `@vitest/coverage-v8`, SonarCloud, (option) gitleaks | après la mise en ligne |

## Failles OWASP traitées (Top 10 2021)
| Mesure | Faille |
|---|---|
| Tests sur des bases séparées : un test ne peut ni lire ni abîmer les données de développement ou de production | A05 Security Misconfiguration (séparation des environnements) |
| Bases et back sans port publié ; `ufw` ; SSH par clé, root interdit ; conteneur non-root ; comptes des bases à moindre privilège ; `-Server` ; Actuator limité et non exposé | A05 Security Misconfiguration |
| HTTPS, HSTS, cookies `Secure` testés | A02 Cryptographic Failures |
| CSP, `nosniff`, `frame-ancestors 'none'` | A03 Injection (XSS, défense en profondeur) ; A05 ; clickjacking |
| Dependabot, `npm audit`, mises à jour automatiques du serveur | A06 Vulnerable and Outdated Components |
| Vraie IP lue seulement depuis le proxy de confiance | A07 (force brute, CWE-307) ; A04 |
| Workflow à permissions minimales, actions à version fixée, aucun secret dans le dépôt, clé de déploiement en lecture seule, déploiement manuel | A08 Software and Data Integrity Failures (chaîne CI/CD) |
| Sauvegardes, copie hors du serveur chiffrée, restauration testée | A08 (intégrité et disponibilité des données) |
| Vraie IP dans les logs ; conservation 6 mois au plus garantie par journald | A09 Security Logging and Monitoring Failures ; RGPD (limitation de la conservation, article 5) |
| 512 Ko par requête | A04 Insecure Design (CWE-400 / CWE-770) |
| Seeder seulement en profil `dev` ou `seed`, lancé à la main, aucun compte | A05 ; A07 |
| Sauvegardes en `600`, copie sur disque chiffré hors cloud | RGPD (sécurité, article 32) |

## Réponses aux questions (validées)
1. Base de tests : `postgres-test` et `mongo-test` dans `docker-compose.yml`. **Oui.**
2. Dépôt : **privé** ; gratuité vérifiée (partie 2) ; clone sur le serveur par une clé de déploiement en lecture seule.
3. Un seul conteneur Caddy. **Oui.**
4. Actuator, `health` seulement, jamais transmis par Caddy. **Oui** (dépendance validée au moment de l'ajouter).
5. Comptes à moindre privilège. **Oui.**
6. Profil `seed` lancé à la main. **Oui.**
7. Script lancé à la main à partir d'un tag, VPS de 4 Go. **Oui.**
8. Sauvegardes : **oui**, avec les règles de rangement de la copie sur mon PC.
9. Logs : **6 mois au plus**, garantis par journald (partie 4).
10. Hébergeur : choisi à la 5f.

## Plus tard (hors étape 5)
- Images construites par la CI et publiées dans un registre, puis déploiement automatique.
- Supervision : alerte si le site ne répond plus, alerte si la sauvegarde a échoué.
- HSTS `preload`.
- Préproduction sur un sous-domaine.
- Limite des requêtes par IP sur toute l'API (Caddy).
- Les éléments « Plus tard » des étapes 3 et 4.

## Règles pour chaque sous-étape
- Explication avant de coder, petites étapes, code et scripts commentés en français.
- Tests livrés avec la fonctionnalité, dont au moins un test d'accès refusé quand c'est pertinent.
- Une ligne dans `securite.md` par protection ajoutée, avec sa référence OWASP.
- Résumé dans `journal.md` à la fin de chaque sous-étape.
- Commandes pour Git Bash (PC) ou le shell du serveur, avec le résultat attendu.
- Front et back lancés par moi ; aucune commande lancée sur le serveur sans que je l'aie lue.
