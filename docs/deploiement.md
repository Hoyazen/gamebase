# Déploiement de Gamebase

> ⚠️ **Procédure prête, pas encore exécutée sur un vrai serveur** (mise en ligne reportée, pénurie de VPS : voir `journal.md`).
> - **Testé sur mon PC** avec la pile de production (`https://localhost`) : images, Caddy, en-têtes, comptes des bases, profil `seed`, sauvegarde et restauration, et les cas d'erreur de `deploy/deploy.sh` (dans un conteneur Debian 13).
> - **Pas encore testé** : tout ce qui demande le serveur (sections 1 à 9, 13, 14, 16, 17, 19 à 21). Les commandes viennent des documentations officielles et seront vérifiées une par une au moment de les taper.

**Serveur prévu** : OVHcloud VPS-1 (2 vCores, 4 Go, 40 Go NVMe), Debian 13, en France. Plan B : Scaleway DEV1-M (annexe).
**Domaine** : `gamebase.me`, chez OVHcloud (DNSSEC activé, adresse `contact@gamebase.me`).
**Report** : le 30/11/2026, aucun VPS-1 n'était disponible en Europe (`docs/preuves/vps-non-disponible.png`).

Conventions :
- **PC** : Git Bash sous Windows.
- **Serveur** : terminal SSH, avec l'utilisateur `deploy` à partir de la section 3, depuis `~/gamebase` à partir de la section 9.
- `203.0.113.42` est une adresse d'exemple : la remplacer par l'IPv4 du serveur.
- Raccourci pour les commandes Docker de production (ajouté à `~/.bashrc` du serveur en section 9) :
  ```bash
  alias dcp='docker compose -f docker-compose.prod.yml --env-file .env.prod'
  ```
- `sudo` demande le mot de passe de `deploy`.

## Sommaire
1. Commander le serveur
2. Première connexion
3. L'utilisateur `deploy`
4. SSH par clé seulement
5. Pare-feu (`ufw`)
6. Mises à jour automatiques
7. Docker
8. Logs : 6 mois au plus (journald)
9. Clé de déploiement GitHub et copie du dépôt
10. Vérifier l'historique Git (PC)
11. Informations légales et tag de la version (PC)
12. Le fichier `.env.prod`
13. Zone DNS OVH
14. Premier déploiement
15. Données de départ (profil `seed`)
16. Premier compte ADMIN
17. Sauvegardes (et `cron`)
18. Copie des sauvegardes sur mon PC
19. Vérifications en production
20. Après 24 heures : HSTS un an (et IPv6)
21. Mettre à jour le site, revenir en arrière
22. Restaurer une sauvegarde
23. Entretien mensuel
- Annexe : plan B Scaleway

---

## 1. Commander le serveur
Espace client OVHcloud : *Bare Metal Cloud → VPS → Commander*.
- **Offre** : VPS-1 (à partir de 4,57 € TTC par mois au 30/11/2026, [page de l'offre](https://www.ovhcloud.com/fr/vps/vps-2gb/)). Vérifier : IPv4 publique incluse, localisation en Europe disponible.
- **Localisation** : France (Gravelines, Roubaix ou Strasbourg), comme le dira la Privacy Policy.
- **Système** : Debian 13, sans application préinstallée.
- **Clé SSH** : coller la clé **publique** (`cat ~/.ssh/gamebase_ed25519.pub`). Jamais la privée.
- **Durée** : au mois, sans engagement.
- Noter pour `legalInfo.js` : OVH SAS, son adresse et son téléphone (mentions légales d'OVHcloud).

À la livraison, noter l'IPv4, l'IPv6 et l'utilisateur créé par OVHcloud (en général `debian`).

## 2. Première connexion
**PC**
```bash
ssh -i ~/.ssh/gamebase_ed25519 debian@203.0.113.42
```
La première fois, SSH affiche l'empreinte du serveur : la comparer si l'espace client l'affiche, puis taper `yes`. Le PC préviendra si elle change un jour.

**Serveur** : mise à jour et heure.
```bash
cat /etc/os-release | head -n 1        # PRETTY_NAME="Debian GNU/Linux 13 (trixie)"
sudo apt update && sudo apt full-upgrade -y
timedatectl                            # Time zone : laisser en UTC (logs et sauvegardes en UTC)
sudo reboot
```
Se reconnecter après une minute.

## 3. L'utilisateur `deploy`
Un seul utilisateur pour l'administration (`sudo`) et le site. On n'utilise ni `root` ni `debian`.

**Serveur** (en `debian`)
```bash
# Mot de passe demandé : il sert seulement à sudo (la connexion se fera par clé). Long, unique,
# rangé dans mon gestionnaire de mots de passe.
sudo adduser --gecos "" deploy
sudo usermod -aG sudo deploy
# La même clé publique que l'utilisateur debian (posée par OVHcloud à l'installation)
sudo install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
sudo install -m 600 -o deploy -g deploy ~/.ssh/authorized_keys /home/deploy/.ssh/authorized_keys
```

**PC** : raccourci à la fin de `~/.ssh/config` :
```
Host gamebase
    HostName 203.0.113.42
    User deploy
    IdentityFile ~/.ssh/gamebase_ed25519
    IdentitiesOnly yes
```
Sans fermer la première connexion, dans un deuxième terminal :
```bash
ssh gamebase
sudo -v          # demande le mot de passe de deploy ; aucune erreur = sudo fonctionne
```
Attendu : `deploy@…:~$`. En cas de problème, la première connexion permet de corriger.

## 4. SSH par clé seulement
Pas de mot de passe (les robots en essaient des milliers par jour), pas de `root`, seulement `deploy`.

**Serveur** (en `deploy`)
```bash
sudo tee /etc/ssh/sshd_config.d/10-gamebase.conf > /dev/null <<'EOF'
# Durcissement SSH de Gamebase
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
AllowUsers deploy
EOF
sudo sshd -t && echo "configuration valide"
sudo systemctl reload ssh
```
- `10-` : OpenSSH garde la première valeur lue, dans l'ordre alphabétique. Un `50-cloud-init.conf` ne peut donc pas l'annuler.
- `sshd -t` vérifie avant de recharger : une faute de frappe ne coupe pas l'accès.

**Vérifier depuis un nouveau terminal du PC** (garder une connexion ouverte) :
```bash
ssh gamebase                                              # fonctionne
ssh -o PubkeyAuthentication=no deploy@203.0.113.42        # attendu : Permission denied (publickey)
ssh -i ~/.ssh/gamebase_ed25519 debian@203.0.113.42        # attendu : Permission denied (AllowUsers)
```
Puis verrouiller `debian` : `sudo usermod --lock --expiredate 1 debian`.

**En cas de blocage** : la console KVM de l'espace client OVHcloud ne passe pas par SSH.

## 5. Pare-feu (`ufw`)
Tout refuser en entrée sauf 22, 80 (redirection, Let's Encrypt) et 443 (TCP, et UDP pour HTTP/3).

**Serveur**
```bash
sudo apt install -y ufw
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp          # AVANT "enable", sinon la connexion en cours serait coupée
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw enable
sudo ufw status verbose
```
Attendu : `Status: active`, `Default: deny (incoming)`, 4 règles en IPv4 et IPv6.

⚠️ **Docker passe avant `ufw`** : un port publié par un conteneur est ouvert sur Internet. Seul Caddy publie des ports ; ne jamais ajouter `ports:` aux bases ni au back.

## 6. Mises à jour automatiques
Correctifs de sécurité Debian chaque jour, redémarrage la nuit si le noyau l'exige.

**Serveur**
```bash
sudo apt install -y unattended-upgrades apt-listchanges
sudo dpkg-reconfigure -f noninteractive unattended-upgrades   # active la tâche quotidienne
sudo tee /etc/apt/apt.conf.d/52gamebase > /dev/null <<'EOF'
// Réglages de Gamebase
// Redémarrage si besoin à 4 h 30 UTC, après la sauvegarde (2 h 30) et la purge du journal (3 h).
// Les conteneurs repartent seuls (restart: unless-stopped).
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
EOF
sudo unattended-upgrade --dry-run --debug 2>&1 | tail -n 5
```
Attendu : aucune erreur. Docker n'est pas mis à jour automatiquement (cela redémarre les conteneurs) : à la main chaque mois (section 23).

## 7. Docker
Depuis le dépôt officiel de Docker. Relire la documentation « Install Docker Engine on Debian » au moment de l'installation.

**Serveur**
```bash
sudo apt install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources > /dev/null <<EOF
Types: deb
URIs: https://download.docker.com/linux/debian
Suites: $(. /etc/os-release && echo "$VERSION_CODENAME")
Components: stable
Signed-By: /etc/apt/keyrings/docker.asc
EOF
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
# deploy peut utiliser Docker sans sudo. Être dans le groupe docker équivaut à être root :
# accepté, car deploy a déjà sudo.
sudo usermod -aG docker deploy
exit
```
**PC** : `ssh gamebase` pour que le groupe soit pris en compte, puis **serveur** :
```bash
docker version --format '{{.Server.Version}}'
docker compose version
docker run --rm hello-world
```
Attendu : une version, puis `Hello from Docker!`.

## 8. Logs : 6 mois au plus (journald)
Les conteneurs écrivent dans journald, qui supprime par date (la rotation de Docker ne le garantit pas).

**Serveur**
```bash
sudo mkdir -p /etc/systemd/journald.conf.d
sudo tee /etc/systemd/journald.conf.d/gamebase.conf > /dev/null <<'EOF'
# Conservation des logs : 6 mois au plus (Privacy Policy)
[Journal]
# Les logs survivent à un redémarrage
Storage=persistent
# Les fichiers de journal plus anciens que 170 jours sont supprimés…
MaxRetentionSec=170day
# …et un nouveau fichier est commencé chaque semaine. journald supprime des fichiers ENTIERS :
# une ligne vit donc au plus 170 + 7 = 177 jours, moins de 6 mois (environ 182 jours).
MaxFileSec=7day
# Plafond de taille en plus, pour ne jamais remplir le disque
SystemMaxUse=1G
EOF
sudo systemctl restart systemd-journald
journalctl --disk-usage
```
Vaut pour tous les logs du serveur. Lire un conteneur : `dcp logs backend` ou `journalctl CONTAINER_NAME=gamebase-prod-backend-1`.
Plus vieille ligne : `journalctl --output=short-iso | head -n 1`.

## 9. Clé de déploiement GitHub et copie du dépôt
Dépôt privé : le serveur reçoit une « deploy key », limitée à ce dépôt et en lecture seule. Un serveur piraté ne permet ni de modifier le code, ni d'accéder à mes autres dépôts.

**Serveur**
```bash
# Sans phrase de passe : la clé reste sur le serveur, ne donne qu'une lecture du dépôt,
# et celui qui aurait accès au serveur aurait déjà le code.
ssh-keygen -t ed25519 -f ~/.ssh/github_deploy -N "" -C "gamebase-server-deploy"
cat ~/.ssh/github_deploy.pub
cat >> ~/.ssh/config <<'EOF'
Host github.com
    IdentityFile ~/.ssh/github_deploy
    IdentitiesOnly yes
EOF
chmod 600 ~/.ssh/config
```

**GitHub** : `Hoyazen/gamebase` → Settings → Deploy keys → Add deploy key.
- Title : `Serveur OVHcloud VPS-1`
- Key : la ligne de `cat ~/.ssh/github_deploy.pub`
- **Ne pas cocher** « Allow write access »

**Serveur**
```bash
ssh -T git@github.com
```
Comparer l'empreinte avec celle publiée par GitHub (ED25519 : `SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU`) avant de taper `yes`.
Attendu : `Hi Hoyazen/gamebase! You've successfully authenticated, but GitHub does not provide shell access.`
```bash
git clone git@github.com:Hoyazen/gamebase.git ~/gamebase
cd ~/gamebase
git push --dry-run origin main     # attendu : refus, la clé est en lecture seule
echo "alias dcp='docker compose -f docker-compose.prod.yml --env-file .env.prod'" >> ~/.bashrc
source ~/.bashrc
```

## 10. Vérifier l'historique Git (PC)
Pas de secret scanning gratuit en dépôt privé : on vérifie tout l'historique à la main, avant la mise en ligne et avant de rendre le dépôt public.

**PC** (racine du projet)
```bash
# 1. Des fichiers sensibles ont-ils été commités un jour ?
git log --all --name-only --format= | sort -u \
  | grep -iE '(^|/)\.env(\.prod)?$|id_(rsa|ed25519)|\.pem$|\.key$|\.p12$|cookies\.txt|\.pgdump$|\.mongo\.gz$'
# 2. Des lignes qui ressemblent à un secret, dans tous les commits ?
git log --all -p \
  | grep -inE 'password\s*[=:]|secret\s*[=:]|jwt_secret|BEGIN [A-Z ]*PRIVATE KEY|mongodb://[^ ]+:[^ ]+@|postgres(ql)?://[^ ]+:[^ ]+@' \
  | grep -vE 'change-me|ci-only-password|TEST_|\$\{|correct horse|wrong password' | head -n 50
```
Attendu : rien pour la première ; pour la seconde, seulement des noms de variables et des valeurs d'exemple.
**Si un vrai secret apparaît** : le changer d'abord (des copies peuvent exister), nettoyer l'historique ensuite.

## 11. Informations légales et tag de la version (PC)
1. Remplir `frontend/src/legalInfo.js` (tout ce qui contient `[À COMPLÉTER`) : éditeur, email `contact@gamebase.me`, directeur de la publication, hébergeur OVH SAS (adresse et téléphone recopiés), `HOSTING_COUNTRY` = `France`, `LEGAL_UPDATED` = date de mise en ligne.
2. Vérifier et tester :
   ```bash
   grep -n "À COMPLÉTER" frontend/src/legalInfo.js     # attendu : aucune ligne
   cd frontend && npm run lint && npm test; cd ..
   ```
3. Commiter, pousser, attendre la CI verte.
4. Tag de la version :
   ```bash
   git switch main && git pull
   git tag -a v1.0.0 -m "premiere mise en ligne"
   git push origin v1.0.0
   ```
   Suivantes : `v1.0.1` (correction), `v1.1.0` (nouveauté).

## 12. Le fichier `.env.prod`
Secrets de production, seulement sur le serveur, différents du développement.

**Serveur** (`~/gamebase`)
```bash
umask 077      # le fichier créé ne sera lisible que par deploy (droits 600)
cat > .env.prod <<EOF
SITE_ADDRESS=gamebase.me
HSTS_MAX_AGE=300
LOG_DRIVER=journald
POSTGRES_DB=gamebase
POSTGRES_USER=gamebase_admin
POSTGRES_PASSWORD=$(openssl rand -hex 24)
APP_DB_USER=gamebase_app
APP_DB_PASSWORD=$(openssl rand -hex 24)
MONGO_DB=gamebase
MONGO_USER=gamebase_admin
MONGO_PASSWORD=$(openssl rand -hex 24)
MONGO_APP_USER=gamebase_app
MONGO_APP_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -base64 32)
EOF
ls -l .env.prod                 # attendu : -rw------- 1 deploy deploy
dcp config --quiet && echo OK   # attendu : OK (toutes les variables sont là)
```
- Générés sur le serveur : ni sur mon PC, ni dans Git, ni par email.
- Garder une copie dans mon gestionnaire de mots de passe. La perdre n'empêche pas de restaurer : seul `JWT_SECRET` changerait (tout le monde déconnecté).
- Jamais commité (dans `.gitignore`), jamais envoyé par messagerie.

## 13. Zone DNS OVH
Juste avant le premier déploiement : Caddy demande le certificat dès son démarrage, et Let's Encrypt vérifie que le domaine pointe vers le serveur.

Espace client : *Web Cloud → Noms de domaine → gamebase.me → Zone DNS*.

**État actuel** (zone par défaut, relevée le 30/11/2026) :
| Type | Sous-domaine | Cible | Rôle |
|---|---|---|---|
| `A` | *(vide)* | `51.91.236.255` | page d'attente d'OVH |
| `A` | `www` | `51.91.236.255` | page d'attente d'OVH |
| `AAAA` | *(vide)* | `2001:41d0:301::29` | page d'attente (IPv6) |
| `AAAA` | `www` | `2001:41d0:301::29` | page d'attente (IPv6) |
| `TXT` | *(vide)* | `"1|www.gamebase.me"` | marqueur de la page d'attente |
| `TXT` | `www` | `"3|welcome"` | marqueur de la page d'attente |
| `CNAME` | `ftp` | | FTP d'un hébergement OVH, inutilisé |
| `NS`, `MX`, `TXT` SPF, `SRV`, `CNAME` `mail`, `smtp`, `pop3`, `imap`, `autoconfig`, `autodiscover`, `ovhmo-selector-1`, `ovhmo-selector-2` | | | serveurs DNS et email `contact@gamebase.me` (DKIM compris) |

**Changements**, dans l'ordre :
| # | Action | Type | Sous-domaine | Cible | TTL | Pourquoi |
|---|---|---|---|---|---|---|
| 1 | Modifier | `A` | *(vide)* | `203.0.113.42` (IPv4 du VPS) | 300 | le site |
| 2 | Supprimer | `A` | `www` | `51.91.236.255` | | remplacé par le `CNAME` (un nom ne peut pas avoir `CNAME` et `A`) |
| 3 | Supprimer | `AAAA` | *(vide)* | `2001:41d0:301::29` | | sinon l'IPv6, et Let's Encrypt qui l'essaie d'abord, tomberaient sur la page d'attente |
| 4 | Supprimer | `AAAA` | `www` | `2001:41d0:301::29` | | même raison |
| 5 | Supprimer | `TXT` | *(vide)* et `www` | `"1|www.gamebase.me"`, `"3|welcome"` | | marqueurs inutiles |
| 5 bis | Supprimer | `CNAME` | `ftp` | | | aucun service FTP |
| 6 | Ajouter | `CNAME` | `www` | `gamebase.me.` (point final) | 300 | `www` suit `gamebase.me` ; Caddy redirige |
| 7 | Ajouter | `CAA` | *(vide)* | flags `0`, tag `issue`, `letsencrypt.org` | 300 | seule Let's Encrypt peut délivrer un certificat |
| — | Ne pas toucher | `NS`, `MX`, SPF, `SRV`, `CNAME` de l'email | | | | le domaine et l'email doivent continuer de marcher |

- Le point final de `gamebase.me.` évite `gamebase.me.gamebase.me` : vérifier l'aperçu avant de valider.
- Vérifier qu'aucune redirection web OVH ne recrée ses `A` / `AAAA`.
- DNSSEC reste activé (OVHcloud signe automatiquement).
- Pas d'`AAAA` vers le VPS pour l'instant (section 20).
- TTL de 5 minutes : une correction se propage vite. À remonter à 3600 une fois stable.

**Vérifier (PC)** après quelques minutes (parfois une heure) :
```bash
nslookup gamebase.me              # attendu : l'IPv4 du VPS, plus 51.91.236.255
nslookup -type=AAAA gamebase.me   # attendu : aucune adresse IPv6 (plus 2001:41d0:301::29)
nslookup www.gamebase.me          # attendu : alias de gamebase.me, même IPv4, aucune IPv6
nslookup -type=TXT gamebase.me    # attendu : le SPF de l'email seulement, plus "1|www.gamebase.me"
nslookup -type=CAA gamebase.me    # attendu : issue "letsencrypt.org"
nslookup -type=MX gamebase.me     # attendu : les serveurs mail d'OVH, inchangés
```
Envoyer un email de test à `contact@gamebase.me` : il doit arriver.

## 14. Premier déploiement
Conditions : sections 1 à 13 faites, DNS propagé, tag `v1.0.0` poussé, CI verte.

**Serveur** (`~/gamebase`)
```bash
./deploy/deploy.sh v1.0.0
```
Le script vérifie le tag, `.env.prod` et l'absence de modification locale, construit les images (quelques minutes), démarre tout et attend les healthchecks. Attendu : `Version v1.0.0 déployée.` et `postgres`, `mongo`, `backend` en `(healthy)`.

Certificat HTTPS :
```bash
dcp logs caddy | grep -iE "certificate obtained|error"
```
Attendu : `certificate obtained successfully` pour `gamebase.me` et `www.gamebase.me`. En cas d'erreur, ne pas relancer en boucle (Let's Encrypt limite les essais) : vérifier le DNS, attendre, puis `dcp restart caddy`.

Le site répond sur `https://gamebase.me`, encore sans contenu.

## 15. Données de départ (profil `seed`)
Le back de production ne charge jamais de données au démarrage. Les fichiers `db/seed/*.json` (inclus dans l'image) sont chargés une fois, à la main.

### Quand le lancer
- Après le premier déploiement.
- Plus tard, seulement si les JSON ont changé et qu'une nouvelle version est déployée.
- Jamais dans un script de démarrage ou de déploiement.

### Commande (serveur, ou PC pour un test)
```bash
dcp run --rm -e SPRING_PROFILES_ACTIVE=prod,seed backend
```
Un conteneur temporaire, sans serveur web, charge les données puis s'arrête ; le back normal continue de tourner. Attendu à la fin :
```
Seed genshin-impact: 0 categories, 0 entries
Seed silver-palace: 5 categories, 110 entries
```
Code de sortie `0` (`echo $?`).

### Ce que fait le chargement
- Upsert par slug : relancer ne crée aucun doublon et ne change pas les ids (les favoris restent valides).
- Une fiche modifiée depuis l'admin n'est pas écrasée (le log l'indique).
- Tier list et filtres sont remplacés par le contenu du fichier.
- Aucun compte n'est créé.

### Si le chargement échoue
L'erreur est à la fin des logs (par exemple `Tier list: entry 'xxx' not found in category 'characters'`). Rien n'est enregistré (une seule transaction) : corriger le fichier, publier une version, relancer.

## 16. Premier compte ADMIN
Détails et raisons : `docs/admin.md`.
1. Sur `https://gamebase.me`, créer un compte dédié à l'administration.
2. **Serveur** (`~/gamebase`) :
   ```bash
   dcp exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -v email="admin@exemple.fr"' \
     < backend/scripts/promote-admin.sql
   ```
   Attendu : une ligne avec `ADMIN`, puis `UPDATE 1`. Aucun mot de passe sur la ligne de commande.
3. Se reconnecter : le lien « Admin » apparaît dans « My account ».

## 17. Sauvegardes

### Ce qui est sauvegardé
`deploy/backup.sh` crée deux fichiers datés (UTC) :
| Fichier | Contenu | Outil |
|---|---|---|
| `gamebase-AAAA-MM-JJ_HHMM.pgdump` | toute la base PostgreSQL | `pg_dump --format=custom` |
| `gamebase-AAAA-MM-JJ_HHMM.mongo.gz` | la base MongoDB | `mongodump --archive --gzip` |

- Les commandes tournent dans les conteneurs : rien à installer, aucun port ouvert.
- Fichiers dans `~/backups` en `600`, écrits en `.part` puis renommés : une sauvegarde interrompue ne passe pas pour complète.
- Plus de 14 jours : supprimées (durée annoncée dans la Privacy Policy).
- Une ligne `OK` ou `ECHEC` par passage dans `~/backups/backup.log`, sans secret.
- Les images ne sont pas sauvegardées ici : elles sont dans Git.
- `deploy.sh` sauvegarde aussi avant chaque déploiement.

### Lancer une sauvegarde à la main
```bash
./deploy/backup.sh
ls -l ~/backups
tail -n 3 ~/backups/backup.log
```
Attendu : `Sauvegarde terminée :` et deux chemins, deux fichiers non vides en `-rw-------`, une ligne `OK`.

### Sauvegarde chaque nuit (`cron`)
**Serveur** : `crontab -e` (choisir `nano` la première fois), puis ajouter :
```
# Sauvegarde des bases de Gamebase chaque nuit à 2 h 30 (heure du serveur : UTC)
30 2 * * * /home/deploy/gamebase/deploy/backup.sh >> /home/deploy/backups/cron.log 2>&1
```
Enregistrer (`Ctrl+O`, `Entrée`, `Ctrl+X`), vérifier avec `crontab -l`.
- 2 h 30 : avant la purge du journal (3 h) et le redémarrage éventuel (4 h 30).
- Le lendemain : `tail -n 3 ~/backups/backup.log` doit montrer un `OK` vers 02:30.

## 18. Copie des sauvegardes sur mon PC
Une sauvegarde sur le même disque que les bases disparaît avec lui. Une fois par semaine, je la copie sur mon PC.

### ⚠️ Ces fichiers contiennent des données personnelles
Emails, hashs, pseudos, favoris, journal des admins : même règles RGPD que la base (art. 32 et 5).
1. **Disque chiffré par BitLocker** : vérifier dans *Paramètres → Confidentialité et sécurité → Chiffrement de l'appareil* que `C:` est activé.
2. **Dossier de mon profil** : `~/Sauvegardes-gamebase`, lisible seulement par mon compte (contrairement à un dossier sur `D:\`).
3. **Jamais dans un dossier synchronisé** (OneDrive, Google Drive…) : les données partiraient chez un autre hébergeur sans que la Privacy Policy le dise. OneDrive synchronise souvent Bureau, Documents et Images : le dossier est à côté. Vérifier l'absence d'icône de nuage.
4. **14 jours au plus**, comptés depuis la sauvegarde.
5. Jamais par email, jamais sur une clé USB non chiffrée.

### Commandes (PC, Git Bash)
```bash
mkdir -p ~/Sauvegardes-gamebase
# -p : garde la date d'origine des fichiers (date de la sauvegarde sur le serveur), utilisée par la suppression.
# "gamebase:" = le raccourci de ~/.ssh/config (section 3)
scp -p 'gamebase:backups/gamebase-*' ~/Sauvegardes-gamebase/
# Supprime les copies de plus de 14 jours
find ~/Sauvegardes-gamebase -name 'gamebase-*' -mtime +14 -delete
ls -l ~/Sauvegardes-gamebase
```

## 19. Vérifications en production
Après le premier déploiement, et après chaque changement de configuration.

**PC**
```bash
# HTTP redirigé vers HTTPS, www vers le domaine nu
curl -sI http://gamebase.me | head -n 3              # 308, Location: https://gamebase.me/
curl -sI https://www.gamebase.me | head -n 3         # 301, Location: https://gamebase.me/
# En-têtes de sécurité (7), sans "Server"
curl -sI https://gamebase.me | grep -iE "strict-transport|content-security|x-content|x-frame|referrer|permissions|^server"
# Actuator non joignable de l'extérieur : la réponse est la page HTML du site, pas {"status":"UP"}
curl -s https://gamebase.me/actuator/health | head -c 60; echo
# Ports des bases et du back fermés vus d'Internet (attendu : échec ou délai dépassé pour chacun)
for port in 5432 27017 8080; do curl -s -m 5 "telnet://gamebase.me:$port" < /dev/null && echo "OUVERT $port" || echo "fermé $port"; done
```

**Navigateur** (`https://gamebase.me`) :
- cadenas valide ; pages, fiches, tier list ; version téléphone ;
- inscription, connexion, favori ; cookie `access_token` en *Secure*, *HttpOnly*, *Strict* ;
- console : aucune erreur CSP, sur chaque type de page ;
- pages légales : plus aucun `[À COMPLÉTER`.

**Serveur** : se tromper une fois de mot de passe, puis :
```bash
dcp logs backend | grep -i "login" | tail -n 3
```
Attendu : mon IP publique, jamais `172.30.0.x`.

**Tests externes** : SSL Labs et securityheaders.com (note A au moins), Lighthouse mobile sur 5 pages (rapports dans `docs/audits/production/`).

## 20. Après 24 heures : HSTS un an (et IPv6)
Si tout fonctionne depuis 24 heures :

**Serveur** (`~/gamebase`)
```bash
sed -i 's/^HSTS_MAX_AGE=.*/HSTS_MAX_AGE=31536000/' .env.prod
grep HSTS .env.prod                     # HSTS_MAX_AGE=31536000
dcp up -d caddy                         # recrée Caddy avec la nouvelle valeur
curl -sI https://gamebase.me | grep -i strict-transport   # max-age=31536000
```
Pas de `preload` : très difficile à annuler.

**IPv6 (facultatif)** : vérifier l'adresse (`ip -6 addr show scope global`) et les règles `(v6)` de `ufw`, ajouter un `AAAA`, tester avec `curl -6 -sI https://gamebase.me`. Sans réponse, retirer l'`AAAA`.

## 21. Mettre à jour le site, revenir en arrière
**PC** : changements poussés, CI verte, nouveau tag :
```bash
git switch main && git pull
git tag -a v1.0.1 -m "description courte"
git push origin v1.0.1
```
**Serveur** (`~/gamebase`)
```bash
./deploy/deploy.sh v1.0.1
```
Le script sauvegarde, construit, redémarre, et affiche la commande de retour arrière.

**Retour arrière** : `./deploy/deploy.sh v1.0.0`. Si la nouvelle version contenait une migration Flyway, l'ancienne refusera la base modifiée : restaurer d'abord la sauvegarde d'avant le déploiement (section 22).
Historique : `cat ~/deploy.log`.

## 22. Restaurer une sauvegarde
Après une perte de données ou sur un nouveau serveur. **Les données actuelles sont remplacées.**

### Commande (serveur, ou PC pour un test)
```bash
./deploy/restore.sh ~/backups/gamebase-AAAA-MM-JJ_HHMM.pgdump ~/backups/gamebase-AAAA-MM-JJ_HHMM.mongo.gz
```
Le script demande de taper `RESTAURER`, puis arrête Caddy et le back, restaure PostgreSQL en une transaction (tout ou rien), restaure MongoDB, redémarre et attend `healthy`.

Nouveau serveur : sections 1 à 14, copier les fichiers (`scp -p ~/Sauvegardes-gamebase/gamebase-… gamebase:backups/`), lancer le script. Ne pas lancer le profil `seed` avant : la sauvegarde contient déjà tout.

### Vérifications après une restauration
```bash
# Nombre de lignes dans les tables principales : à comparer avec les valeurs d'avant
dcp exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM entries) AS entries, (SELECT count(*) FROM favorites) AS favorites, (SELECT count(*) FROM audit_events) AS audit;"'
# Nombre de documents MongoDB
dcp exec mongo sh -c 'mongosh -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --quiet "$MONGO_INITDB_DATABASE" --eval "db.entry_details.countDocuments()"'
dcp ps
```
Puis : une fiche avec son détail, connexion avec un compte existant, « Data consistency » sans orphelin.

### Tests de restauration réalisés
| Date | Où | Sauvegarde | Résultat |
|---|---|---|---|
| 2026-11-30 | pile de production sur mon PC : `dcp down -v`, pile relancée vide, restauration | sauvegarde locale du jour | **réussie**. « non » → annulé ; « RESTAURER » → complet. Mêmes nombres (users 1, entries 110, favorites 1, documents 21), compte et favori retrouvés, 0 orphelin |
| *(après la mise en ligne)* | PC, à partir d'une vraie sauvegarde du serveur | | |

## 23. Entretien mensuel
| Quoi | Commande (serveur, sauf mention) |
|---|---|
| Docker et système | `sudo apt update && sudo apt upgrade` (à une heure creuse : les conteneurs redémarrent) |
| Disque | `df -h /` (alerte au-delà de 80 %) ; `docker system df` ; `docker image prune -f` |
| Logs | `journalctl --disk-usage` ; `journalctl --output=short-iso \| head -n 1` (moins de 6 mois) |
| Sauvegardes | `tail -n 7 ~/backups/backup.log` : un `OK` par nuit ; copie sur le PC (section 18) |
| Comptes ADMIN | `docs/admin.md`, « Voir les comptes ADMIN » |
| Dépendances | PR Dependabot (fusionner si la CI est verte), puis nouveau tag |
| Tentatives SSH | `journalctl -u ssh --since "7 days ago" \| grep -c "Invalid user"` : beaucoup d'essais refusés, c'est normal |

---

## Annexe : plan B Scaleway (DEV1-M, Paris)
Même procédure, avec ces différences :
- **Commande** : *Instances → Create Instance*, zone PAR, type DEV1-M (environ 14,74 € par mois sans disque ni IPv4, [tarifs](https://www.scaleway.com/en/pricing/virtual-instances-pricing/)), Debian 13. Ajouter un disque de 40 Go et une IPv4 flexible (facturés à part). Clé SSH dans *Project → SSH keys* avant de créer l'instance.
- **Première connexion** : en `root`. Sections 3 et 4 identiques, avec les `authorized_keys` de root (pas de `sudo` en root).
- **Pare-feu** : ouvrir les « security groups » sur 22, 80, 443 (TCP) et 443 (UDP), et garder `ufw`.
- **DNS** : reste chez OVHcloud, seule l'IPv4 change.
- **`legalInfo.js`** : hébergeur Scaleway SAS, pays France.
- **Console de secours** : *Instance → Console*.
