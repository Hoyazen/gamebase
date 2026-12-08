# Plan de l'étape 5 : intégration continue, Docker de production et mise en ligne

Case cochée = fait, testé et vérifié.
**Statut** : validé. 5a, 5b, 5d et 5e faites ; **5f : procédure prête, mise en ligne reportée** après l'examen du 14 décembre 2026 (pénurie de VPS). Priorité : un site fini et en ligne ; SonarCloud et couverture viennent après.

## Périmètre
- **Avant la mise en ligne** : 5a (base de tests séparée), 5b (CI, Dependabot), 5d (Docker de production, HTTPS), 5e (données de départ, sauvegardes), 5f (mise en ligne).
- **Après** : couverture et SonarCloud, documentation du titre.
- **Hors étape** : Discord, emails, traduction, édition des jeux depuis l'admin, supervision avancée, plusieurs serveurs.

## Décisions
| Sujet | Décision |
|---|---|
| Hébergement | VPS de 4 Go chez un hébergeur européen |
| Lancement | Docker Compose |
| Domaine | `gamebase.me` |
| Poste | Windows, Git Bash |
| Base de tests | conteneurs `postgres-test` et `mongo-test` (pas Testcontainers) |
| Dépôt | privé, cloné par une clé de déploiement en lecture seule |
| Front et proxy | un seul conteneur Caddy |
| Healthcheck | Actuator, `health` seulement, jamais transmis par Caddy |
| Comptes des bases | moindre privilège |
| Données de départ | profil `seed` lancé à la main |
| Déploiement | script manuel à partir d'un tag |
| Sauvegardes | chaque nuit, 14 jours, copie hebdomadaire sur mon PC |
| Logs | 6 mois au plus |

## Trouvé en relisant le dépôt
- Les tests écrivaient dans ma base de développement (`application.properties` lit `../.env`).
- `localhost` en dur pour les bases : dans Docker, il faut le nom du service.
- `backend/AccountPage.jsx` : fichier vide commité par erreur.
- Tag `etape-2` absent.
- README réduit au titre.
- Pas de script inline dans `index.html` : une CSP stricte est possible.

---

## 1. Environnement de tests séparé
- `postgres-test` et `mongo-test` dans `docker-compose.yml`, profil Compose `test`, ports 5433 et 27018 sur `127.0.0.1`, données en mémoire (`tmpfs`).
- `application-test.properties` lit les variables `TEST_*`.
- Profil `test` imposé par Maven : sans les bases de test, les tests échouent au lieu d'écrire ailleurs.
- En CI, les mêmes ports viennent des conteneurs de service.
- Mockito déclaré comme agent Java (plugins déjà gérés par Spring Boot) : plus d'avertissement « self-attaching ».

---

## 2. Intégration continue et dépendances

### Gratuit pour un dépôt privé (GitHub Free, vérifié le 30/11/2026)
| Fonction | Disponible ? | Source |
|---|---|---|
| GitHub Actions | oui, 12 $ de crédit par mois (~2 000 minutes Linux). Sans moyen de paiement, les jobs s'arrêtent au lieu de coûter | [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| Dependabot (alertes, mises à jour de sécurité et de versions) | oui | [GitHub security features](https://docs.github.com/en/code-security/getting-started/github-security-features) |
| Secret scanning | **non** (offres payantes ou dépôts publics) | [Secret scanning scope](https://docs.github.com/en/code-security/reference/secret-security/secret-scanning-scope) |
| Push protection | **non** pour un dépôt privé | [About push protection](https://docs.github.com/en/code-security/concepts/secret-security/about-push-protection) |

**Conséquences**
- Une CI prend 5 à 8 minutes : 250 à 400 passages par mois, largement assez. Cache Maven et npm, `concurrency`, aucun moyen de paiement.
- Dependabot mensuel et groupé (ses PR consomment des minutes) ; les mises à jour de sécurité arrivent tout de suite.
- À la place du secret scanning : `.env` ignoré, aucun secret dans le code, clé JWT générée en CI, et vérification de tout l'historique avant la mise en ligne. Option plus tard : gitleaks.

### `.github/workflows/ci.yml`
| Job | Étapes |
|---|---|
| `backend` | `postgres:17` et `mongo:8` en services, Java 21, clé JWT générée, `./mvnw verify` |
| `frontend` | `npm ci`, `lint`, `npm audit --omit=dev --audit-level=high`, `test`, `build` |

`permissions: contents: read`, actions officielles à version fixée, `concurrency`, badge dans le README.

### Dependabot
`maven`, `npm`, `github-actions`, puis `docker`. Mensuel, groupé, chaque PR passe par la CI.

---

## 3. Docker de production

```
Internet ──443/80──► caddy ──/api/*──► backend:8080 ──► postgres:5432
                      │                                 └► mongo:27017
                      └── fichiers du front (dist/)
```
Seul Caddy publie des ports.

- **Back** (`backend/Dockerfile`) : build sur JDK 21 (tests en CI), image finale JRE 21 Alpine, seulement le `.jar`, utilisateur non-root, `-XX:MaxRAMPercentage=75`.
- **Front** (`frontend/Dockerfile`) : build Node Alpine, image finale Caddy avec `dist/` et le `Caddyfile`.

### `docker-compose.prod.yml`
| Service | Points clés |
|---|---|
| `postgres` | pas de `ports`, volume, `healthcheck`, script du compte de l'application |
| `mongo` | pas de `ports`, volume, `healthcheck`, script du compte de l'application |
| `backend` | pas de `ports`, attend les bases saines, profil `prod`, `healthcheck` Actuator, limite mémoire |
| `caddy` | ports 80, 443, 443/udp, volumes des certificats, attend le back |

- `restart: unless-stopped` partout.
- Secrets dans `.env.prod` sur le serveur seulement (`600`), modèle `.env.prod.example` sans valeurs.
- Comptes à moindre privilège : PostgreSQL propriétaire de la seule base gamebase, MongoDB `readWrite` sur gamebase.
- Sous-réseau Docker fixé (proxy de confiance).
- ⚠️ Docker passe avant `ufw` : aucun `ports:` sur les bases ni le back.
- Tout est d'abord testé sur mon PC en `https://localhost`.

---

## 4. HTTPS, en-têtes, proxy, taille des requêtes, logs

### `Caddyfile` (principe)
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
| HTTPS automatique | Let's Encrypt par Caddy, HTTP redirigé |
| HSTS | 5 minutes au départ, un an après 24 h ; pas de `preload` |
| CSP | seulement le site lui-même, `frame-ancestors 'none'` contre le clickjacking |
| `nosniff`, `Referrer-Policy`, `Permissions-Policy` | type respecté, adresse non envoyée ailleurs, fonctions inutiles coupées |
| Cache | long pour `assets/`, aucun pour `index.html` |
| 512 Ko sur `/api` | 413 avant d'atteindre Java |

Vérifié avec `curl -I` : aucun doublon avec Spring Security.

### Cookie `Secure`
Vrai hors `dev`, testé. `FRONT_URL=https://gamebase.me` sur le serveur.

### Vraie adresse IP
- Caddy remplace le `X-Forwarded-For` envoyé par le client.
- Profil `prod` : `forward-headers-strategy=native`, `internal-proxies` = le sous-réseau Docker seulement. `getRemoteAddr()` donne la vraie IP sans changer le code.
- Écarté : `framework`, qui croit l'en-tête quelle que soit sa provenance.
- Testé sur un vrai Tomcat, dans les deux cas.

### Logs : 6 mois au plus
La rotation de Docker se fait par taille : avec peu de visiteurs, 50 Mo peuvent durer des années. On passe par journald, qui supprime par date :
- `Storage=persistent`, `MaxRetentionSec=170day`, `MaxFileSec=7day` (fichiers entiers supprimés : 177 jours au plus), `SystemMaxUse=1G`.
- Caddy n'écrit pas de journal d'accès (minimisation RGPD).
- `LOG_RETENTION = '6 months at most'` dans `legalInfo.js`.

---

## 5. Données de départ en production
- `DevDataSeeder` en `@Profile({"dev", "seed"})`. Le profil `seed` démarre sans serveur web et s'arrête après le chargement.
- Lancé à la main, jamais dans un script de démarrage. Aucun compte dans le JSON.
- Relançable sans doublon, ne touche pas aux fiches modifiées par l'admin.

## 6. Sauvegardes et restauration
- `deploy/backup.sh` chaque nuit : `pg_dump -Fc` et `mongodump --archive --gzip`, fichiers en `600`, 14 jours, une ligne de log.
- Copie hebdomadaire sur mon PC : données personnelles, donc disque BitLocker, dossier du profil, jamais de cloud, 14 jours.
- `deploy/restore.sh` : confirmation, back arrêté, restauration, vérifications.
- Testée en 5e sur mon PC ; à refaire avec une vraie sauvegarde du serveur.
- Privacy Policy : un compte supprimé reste au plus 14 jours dans les sauvegardes.

## 7. Sécurisation du serveur
| Mesure | Comment |
|---|---|
| Utilisateur non-root | `deploy` avec `sudo` |
| SSH par clé | `ed25519`, testée dans un deuxième terminal avant de couper les mots de passe et `root` |
| Pare-feu | `ufw` : 22, 80, 443 (et 443/udp) |
| Mises à jour | `unattended-upgrades`, redémarrage la nuit |
| Docker | dépôt officiel ; groupe `docker` = root (accepté pour `deploy`) |
| Clé GitHub | propre au serveur, lecture seule, ce dépôt seulement |
| Option | `fail2ban` |

## 8. Déploiement
`deploy/deploy.sh <tag>` à la main : récupère le tag, sauvegarde, construit et démarre, attend les healthchecks. Retour arrière : relancer avec le tag précédent (et restaurer si une migration a changé la base).
Écartés : images construites par la CI, déploiement automatique (clé du serveur dans GitHub).

## 9. Avant la mise en ligne
- [ ] `legalInfo.js` complété (hébergeur connu à la 5f)
- [ ] Vrai classement de la tier list
- [ ] Compte ADMIN dédié en production
- Gardé tel quel en V1 : bouton Discord désactivé, « EN » non cliquable, `labels.js`.

---

## Sous-étapes

### 5a : base de tests séparée et ménage
- [x] Bases de test, `application-test.properties`, variables `TEST_*`
- [x] Profil `test` imposé par Maven, agent Mockito
- [x] `POSTGRES_HOST` / `MONGO_HOST`, `localhost` par défaut
- [x] `backend/AccountPage.jsx` supprimé, tag `etape-2`
- [x] Vérifié : sans bases de test, échec vers `localhost:5433` ; avec, 228 tests au vert ; base de développement inchangée

### 5b : CI et Dependabot
- [x] `ci.yml` (permissions minimales, `concurrency`, `timeout-minutes`)
- [x] `dependabot.yml` (mensuel, groupé, majeures à part)
- [x] README court avec badge
- [x] Vérifié : premier push au vert ; test cassé exprès → rouge ; Dependabot activé sans moyen de paiement
- [x] Deux premières PR Dependabot examinées (outils npm, Maven 3.10.2 qui passait `mvnw.cmd` en CRLF → `.gitattributes`)
- Constaté : pas de protection de branche en dépôt privé gratuit. Règle personnelle : ne fusionner qu'avec la CI verte.

### 5d : Docker de production (sur mon PC)
- [x] Dockerfiles, `.dockerignore`, `Caddyfile` (adresse et HSTS en variables)
- [x] `docker-compose.prod.yml` (projet `gamebase-prod`), `deploy/initdb/`, `.env.prod.example`, logs `journald`
- [x] Profil `prod`, Actuator `health`
- [x] Tests : vraie IP derrière le proxy, en-tête ignoré sinon, cookies `Secure`, Actuator limité → 235 tests
- [x] Job CI `docker` et Dependabot `docker`
- [x] `.gitattributes` (scripts `.sh` en LF), `MONGO_AUTH_DB`
- Un healthcheck en échec ne redémarre pas le conteneur : il sert à l'ordre de démarrage et à `docker compose ps`.
- Image du back : ~420 Mo, sans JDK ni sources.
- [x] Vérifié sur `https://localhost` : services `healthy`, seul Caddy publie, cookies, CSP, en-têtes, 308, Actuator fermé, 413, `uid=100(app)`, comptes à moindre privilège, vraie IP dans les logs
- Correction : MongoDB ne refuse pas `listDatabases`, il ne montre que les bases autorisées. La preuve du moindre privilège est cette liste réduite, plus le refus de lire `admin.system.users`.

### 5e : données de départ et sauvegardes (sur mon PC)
- [ ] Vrai classement de la tier list (en attente)
- [x] Profil `seed`, tests `SeedProfileTest` et `ProdProfileTest`
- [x] Trouvé par le test : sans serveur web, la chaîne de filtres ne pouvait pas être créée → `@ConditionalOnWebApplication`
- [x] `backup.sh` et `restore.sh`
- [x] `deploiement.md` commencé
- [x] Privacy Policy : 14 jours et 6 mois, testé
- [x] Vérifié : 237 tests ; `seed` deux fois sans doublon ; sauvegarde, `down -v`, restauration (« non » puis « RESTAURER »), mêmes nombres, 0 orphelin
- Le vrai classement : modifier `silver-palace.json`, déployer, relancer `seed`.

### 5f : procédure prête, mise en ligne reportée
Reportée après l'examen, sauf retour du VPS-1 en stock. Le 30/11/2026, aucun VPS-1 ni VPS-2 en Europe (`docs/preuves/vps-non-disponible.png`), les autres offres coûtaient 3 à 4 fois plus (comparatif dans `journal.md`). Plan B : Scaleway DEV1-M. Démonstration possible sur la pile locale.

**Fait sans serveur**
- [x] Serveur prévu, domaine et email chez OVHcloud, clé SSH créée
- [x] `docs/deploiement.md` complet, avec un avertissement en tête
- [x] `deploy/deploy.sh` : tag obligatoire, pas de root, `.env.prod` en `600`, pas de modification locale, sauvegarde, `up --wait`, journal, retour arrière ; tout dans `main()` pour que le `checkout` ne modifie pas le script en cours
- [x] Testé dans Debian 13 : 5 refus et un échec volontaire ; deux défauts corrigés (`trap ERR` → `trap EXIT`, variables `local` → globales)
- [x] `admin.md` : commande de production
- [x] Journal : « Mise en ligne reportée »

**Quand un serveur sera loué**
- [ ] Suivre `deploiement.md` pas à pas et le corriger, puis retirer l'avertissement
- [ ] Louer le VPS, régler le DNS
- [ ] Sécurisation, journald, clé de déploiement
- [ ] Vérifier l'historique Git
- [ ] `legalInfo.js`, tag
- [ ] Premier déploiement, `seed`, compte ADMIN
- [ ] `cron`, première copie restaurée en local
- [ ] HSTS un an après 24 h
- [ ] Vérifications en production, SSL Labs, securityheaders.com, Lighthouse

---

## Après la mise en ligne
- Qualité : JaCoCo, couverture Vitest, SonarCloud (gratuit en privé jusqu'à 50 000 lignes, [plans](https://docs.sonarsource.com/sonarqube-cloud/administering-sonarcloud/managing-subscription/subscription-plans)), lancé par la CI.
- [x] `docs/plan-de-tests.md`
- [x] `docs/dossier/sources.md`
- **Code gelé le 30/11/2026** (dossier le 11 décembre, examen le 14) : corrections indispensables seulement. Version figée : `v1.0.0`.
- Option : gitleaks dans la CI.

## Dépendances et outils
| Où | Quoi | Quand |
|---|---|---|
| Back | `maven-dependency-plugin`, `maven-surefire-plugin` réglés | 5a |
| Back | `spring-boot-starter-actuator` | 5d |
| Images | `eclipse-temurin` 21, `node` LTS Alpine, `caddy` 2 | 5d |
| GitHub | actions officielles, Dependabot | 5b |
| Serveur | Docker, `ufw`, `unattended-upgrades`, journald, (option) `fail2ban` | 5f |
| Après | JaCoCo, `@vitest/coverage-v8`, SonarCloud, (option) gitleaks | après la mise en ligne |

## Failles OWASP traitées
| Mesure | Faille |
|---|---|
| Bases de test séparées | A05 |
| Aucun port publié hors Caddy, `ufw`, SSH par clé, non-root, moindre privilège, `-Server`, Actuator limité | A05 |
| HTTPS, HSTS, cookies `Secure` | A02 |
| CSP, `nosniff`, `frame-ancestors 'none'` | A03 (XSS) ; A05 ; clickjacking |
| Dependabot, `npm audit`, mises à jour du serveur | A06 |
| Vraie IP seulement depuis le proxy de confiance | A07 (CWE-307) ; A04 |
| CI à permissions minimales, clé en lecture seule, déploiement manuel | A08 (chaîne CI/CD) |
| Sauvegardes, copie chiffrée, restauration testée | A08 |
| Vraie IP dans les logs, 6 mois garantis | A09 ; RGPD (art. 5) |
| 512 Ko par requête | A04 (CWE-400, CWE-770) |
| Seeder en `dev` ou `seed` seulement, aucun compte | A05 ; A07 |
| Sauvegardes en `600`, copie sur disque chiffré hors cloud | RGPD (art. 32) |

## Réponses aux questions (validées)
1. Bases de test dans `docker-compose.yml` : oui.
2. Dépôt privé, clé de déploiement en lecture seule.
3. Un seul conteneur Caddy : oui.
4. Actuator `health` seulement : oui.
5. Comptes à moindre privilège : oui.
6. Profil `seed` à la main : oui.
7. Script à partir d'un tag, VPS de 4 Go : oui.
8. Sauvegardes, avec les règles de la copie sur PC : oui.
9. Logs 6 mois au plus, via journald.
10. Hébergeur choisi à la 5f.

## Plus tard
- Images construites par la CI, déploiement automatique.
- Supervision : site qui ne répond plus, sauvegarde ratée.
- HSTS `preload`, préproduction, limite de requêtes par IP sur toute l'API.
- Les « Plus tard » des étapes 3 et 4.

## Règles pour chaque sous-étape
- Explication avant de coder, petites étapes, code et scripts commentés en français.
- Tests avec la fonctionnalité, dont un accès refusé quand c'est pertinent.
- Une ligne dans `securite.md` par protection.
- Résumé dans `journal.md`.
- Commandes Git Bash ou serveur, avec le résultat attendu.
- Front et back lancés par moi ; aucune commande serveur sans que je l'aie lue.
