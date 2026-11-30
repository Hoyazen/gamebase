# Déploiement de Gamebase

> ⚠️ **Procédure prête, mais pas encore exécutée sur un vrai serveur.**
> La mise en ligne est reportée (pénurie de VPS, voir `journal.md`, « Mise en ligne reportée »).
> - **Testé sur mon PC**, avec la pile de production (`https://localhost`) : images Docker, Caddy, en-têtes, comptes des bases à moindre privilège, données de départ (profil `seed`), sauvegarde et restauration (étapes 5d et 5e) ; comportement de `deploy/deploy.sh` dans ses cas d'erreur (dans un conteneur Debian 13).
> - **Pas encore testé** : tout ce qui demande le serveur (sections 1 à 9, 13, 14, 16, 17 et 19 à 21). Les commandes viennent de la documentation officielle (Debian, Docker, GitHub, OVHcloud) et devront être **vérifiées une par une au moment de les taper**. Chaque écart sera corrigé dans ce document.

**Serveur prévu** : OVHcloud **VPS-1** (2 vCores, 4 Go de RAM, 40 Go NVMe), **Debian 13**, datacenter en **France**. Plan B : Scaleway DEV1-M (Paris), voir l'annexe.
**Domaine** : `gamebase.me`, chez OVHcloud (zone DNS OVH, DNSSEC activé, adresse `contact@gamebase.me`).
**Pourquoi la mise en ligne est reportée** : le 30/11/2026, le configurateur d'OVHcloud n'avait aucune localisation disponible en Europe pour le VPS-1 (capture : `docs/preuves/vps-non-disponible.png`).

Conventions :
- **PC** : commandes à taper dans **Git Bash**, sous Windows.
- **Serveur** : commandes à taper dans le terminal du serveur (connexion SSH). À partir de la section 3, toujours avec l'utilisateur `deploy`, et à partir de la section 9 depuis le dossier du projet (`~/gamebase`).
- `203.0.113.42` est une **adresse d'exemple** : la remplacer par l'IPv4 réelle du serveur.
- Toutes les commandes Docker de production passent par le même fichier et les mêmes variables. Pour les raccourcir :
  ```bash
  alias dcp='docker compose -f docker-compose.prod.yml --env-file .env.prod'
  ```
  Sur le serveur, cet alias est ajouté une fois pour toutes à `~/.bashrc` (section 9).
- `sudo` demande le mot de passe de l'utilisateur `deploy` (pas celui de root).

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
Dans l'espace client OVHcloud : *Bare Metal Cloud → VPS → Commander*.
- **Offre** : VPS-1 (2 vCores, 4 Go de RAM, 40 Go NVMe, à partir de 3,81 € HT / 4,57 € TTC par mois au 30/11/2026, [page de l'offre](https://www.ovhcloud.com/fr/vps/vps-2gb/)). Vérifier : **IPv4 publique incluse**, et une localisation **en Europe** disponible. Le 30/11/2026, aucune ne l'était (`docs/preuves/vps-non-disponible.png`).
- **Localisation** : un datacenter en **France** (Gravelines, Roubaix ou Strasbourg) : les données restent en France, ce que dira la Privacy Policy.
- **Système** : **Debian 13**, sans application préinstallée (on installe Docker nous-mêmes, depuis sa source officielle).
- **Clé SSH** : coller la clé **publique** (`cat ~/.ssh/gamebase_ed25519.pub`, une ligne qui commence par `ssh-ed25519`). Jamais la clé privée.
- **Durée** : au mois, sans engagement.
- Noter, pour `legalInfo.js` (section 11) : **OVH SAS**, son adresse et son téléphone, tels qu'ils apparaissent dans les mentions légales d'OVHcloud au moment de la commande.

Après la livraison (email et espace client) : noter l'**IPv4**, l'**IPv6**, et le **nom de l'utilisateur** créé par OVHcloud (sur leurs images Debian : en général `debian`, avec `sudo`).

## 2. Première connexion
**PC**
```bash
ssh -i ~/.ssh/gamebase_ed25519 debian@203.0.113.42
```
- `The authenticity of host … can't be established` + une empreinte `SHA256:…` : normal la première fois. Si l'espace client OVHcloud affiche l'empreinte du serveur, la comparer. Taper `yes` : le PC la retient, et préviendra si elle change un jour (signe d'une usurpation).
- La phrase de passe de la clé est demandée.

**Serveur** : mettre le système à jour et vérifier l'heure.
```bash
cat /etc/os-release | head -n 1        # PRETTY_NAME="Debian GNU/Linux 13 (trixie)"
sudo apt update && sudo apt full-upgrade -y
timedatectl                            # Time zone : laisser en UTC (logs et sauvegardes en UTC)
sudo reboot
```
Après le redémarrage (une minute), se reconnecter avec la même commande.

## 3. L'utilisateur `deploy`
Un utilisateur à mon nom de service, qui fera tout : administration (`sudo`) et lancement du site. On n'utilise ni `root`, ni l'utilisateur générique `debian`.

**Serveur** (connecté en `debian`)
```bash
# Mot de passe demandé : il sert seulement à sudo (la connexion se fera par clé). Long, unique,
# rangé dans mon gestionnaire de mots de passe.
sudo adduser --gecos "" deploy
sudo usermod -aG sudo deploy
# La même clé publique que l'utilisateur debian (posée par OVHcloud à l'installation)
sudo install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
sudo install -m 600 -o deploy -g deploy ~/.ssh/authorized_keys /home/deploy/.ssh/authorized_keys
```

**PC** : un raccourci pour ne plus taper l'adresse, l'utilisateur et la clé. Ajouter à la fin de `~/.ssh/config` (créer le fichier s'il n'existe pas) :
```
Host gamebase
    HostName 203.0.113.42
    User deploy
    IdentityFile ~/.ssh/gamebase_ed25519
    IdentitiesOnly yes
```
**Sans fermer la première connexion**, ouvrir un **deuxième** terminal Git Bash :
```bash
ssh gamebase
sudo -v          # demande le mot de passe de deploy ; aucune erreur = sudo fonctionne
```
Résultat attendu : l'invite `deploy@…:~$`. Si ça ne marche pas, la première connexion (encore ouverte) permet de corriger.

## 4. SSH par clé seulement
Interdire la connexion par mot de passe (les robots en essaient des milliers par jour) et la connexion de `root`, et n'autoriser que `deploy`.

**Serveur** (connecté en `deploy`)
```bash
sudo tee /etc/ssh/sshd_config.d/10-gamebase.conf > /dev/null <<'EOF'
# Durcissement SSH de Gamebase (étape 5f)
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
AllowUsers deploy
EOF
sudo sshd -t && echo "configuration valide"
sudo systemctl reload ssh
```
- Le fichier commence par `10-` : OpenSSH garde **la première valeur lue** pour chaque réglage, et lit les fichiers de `sshd_config.d/` par ordre alphabétique. Un fichier posé par l'installation (par exemple `50-cloud-init.conf` avec `PasswordAuthentication yes`) ne peut donc pas l'annuler.
- `sshd -t` vérifie la configuration **avant** de la recharger : une faute de frappe ne coupe pas l'accès.

**Vérifier, dans un nouveau terminal du PC** (garder une connexion ouverte en secours) :
```bash
ssh gamebase                                              # fonctionne
ssh -o PubkeyAuthentication=no deploy@203.0.113.42        # attendu : Permission denied (publickey)
ssh -i ~/.ssh/gamebase_ed25519 debian@203.0.113.42        # attendu : Permission denied (AllowUsers)
```
Puis verrouiller l'utilisateur `debian`, devenu inutile : `sudo usermod --lock --expiredate 1 debian`.

**En cas de blocage** : l'espace client OVHcloud donne une **console** (KVM) qui ne passe pas par SSH. Elle permet de corriger `/etc/ssh/sshd_config.d/10-gamebase.conf`.

## 5. Pare-feu (`ufw`)
Tout refuser en entrée, sauf SSH (22), HTTP (80, pour la redirection et Let's Encrypt) et HTTPS (443, et 443/udp pour HTTP/3).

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
Attendu : `Status: active`, `Default: deny (incoming)`, et les 4 règles (en IPv4 et IPv6).

⚠️ **Docker contourne `ufw`** : un port publié par un conteneur (`ports:` dans un fichier compose) est ouvert sur Internet même si `ufw` ne l'autorise pas. C'est pour ça que `docker-compose.prod.yml` ne publie **que** les ports de Caddy. Ne jamais ajouter `ports:` aux bases ou au back.

## 6. Mises à jour automatiques
Les correctifs de sécurité de Debian s'installent chaque jour, et le serveur redémarre la nuit si le noyau l'exige.

**Serveur**
```bash
sudo apt install -y unattended-upgrades apt-listchanges
sudo dpkg-reconfigure -f noninteractive unattended-upgrades   # active la tâche quotidienne
sudo tee /etc/apt/apt.conf.d/52gamebase > /dev/null <<'EOF'
// Réglages de Gamebase (étape 5f)
// Redémarrage automatique si une mise à jour l'exige (noyau…), à 4 h 30 UTC :
// après la sauvegarde de 2 h 30 et la purge du journal de 3 h. Les conteneurs repartent seuls
// (restart: unless-stopped).
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
EOF
sudo unattended-upgrade --dry-run --debug 2>&1 | tail -n 5
```
Attendu : aucune erreur. Par défaut, seules les mises à jour de **sécurité** de Debian sont installées automatiquement.
Docker (dépôt de Docker, section 7) n'est **pas** mis à jour automatiquement : une mise à jour redémarre tous les conteneurs. Il est mis à jour à la main, une fois par mois (section 23).

## 7. Docker
Installation depuis le **dépôt officiel de Docker** (paquets plus récents que ceux de Debian). Commandes de la documentation officielle « Install Docker Engine on Debian » : **la relire au moment de l'installation**, elles peuvent avoir changé.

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
**PC** : se reconnecter (`ssh gamebase`) pour que le groupe soit pris en compte, puis **serveur** :
```bash
docker version --format '{{.Server.Version}}'
docker compose version
docker run --rm hello-world
```
Attendu : une version, puis `Hello from Docker!`.

## 8. Logs : 6 mois au plus (journald)
Les conteneurs écrivent leurs logs dans le journal du système (pilote `journald`, `docker-compose.prod.yml`). journald les supprime **par date**, ce que la rotation par taille de Docker ne garantit pas.

**Serveur**
```bash
sudo mkdir -p /etc/systemd/journald.conf.d
sudo tee /etc/systemd/journald.conf.d/gamebase.conf > /dev/null <<'EOF'
# Conservation des logs : 6 mois au plus (Privacy Policy), étape 5f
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
Ce réglage vaut pour tous les logs du serveur (SSH, système, conteneurs) : 6 mois au plus pour tout.
Lire les logs d'un conteneur : `dcp logs backend` (comme d'habitude), ou `journalctl CONTAINER_NAME=gamebase-prod-backend-1`.
Vérifier la plus vieille ligne (à faire de temps en temps) : `journalctl --output=short-iso | head -n 1`.

## 9. Clé de déploiement GitHub et copie du dépôt
Le dépôt est **privé** : le serveur a besoin d'une clé pour le cloner. On lui donne une **clé de déploiement** (« deploy key ») : elle ne donne accès qu'à **ce** dépôt, et en **lecture seule**. Si le serveur était piraté, cette clé ne permettrait ni de modifier le code, ni d'accéder à mes autres dépôts.

**Serveur** : créer la clé.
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

**GitHub** (navigateur) : dépôt `Hoyazen/gamebase` → **Settings** → **Deploy keys** → **Add deploy key**.
- *Title* : `Serveur OVHcloud VPS-1`
- *Key* : coller la ligne affichée par `cat ~/.ssh/github_deploy.pub`
- **Ne pas cocher** « Allow write access »
- **Add key**

**Serveur** : tester, puis cloner.
```bash
ssh -T git@github.com
```
À la première connexion, SSH affiche l'empreinte de GitHub : la comparer à celle publiée dans la documentation de GitHub (« GitHub's SSH key fingerprints »). Pour la clé `ED25519` : `SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU`. Taper `yes` seulement si elles sont identiques.
Attendu : `Hi Hoyazen/gamebase! You've successfully authenticated, but GitHub does not provide shell access.`
```bash
git clone git@github.com:Hoyazen/gamebase.git ~/gamebase
cd ~/gamebase
git push --dry-run origin main     # attendu : refus, la clé est en lecture seule
echo "alias dcp='docker compose -f docker-compose.prod.yml --env-file .env.prod'" >> ~/.bashrc
source ~/.bashrc
```

## 10. Vérifier l'historique Git (PC)
Le secret scanning de GitHub n'est pas gratuit pour un dépôt privé : on vérifie à la main que **tout l'historique** (pas seulement la dernière version) ne contient aucun secret. À faire avant la première mise en ligne, et avant de rendre le dépôt public un jour.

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
Attendu : **aucune ligne** pour la première commande ; pour la seconde, seulement des noms de variables, des valeurs d'exemple ou de test.
**Si un vrai secret apparaît** : le supprimer de l'historique ne suffit pas (des copies peuvent exister). Il faut le **changer** (nouveau mot de passe, nouvelle clé), puis seulement nettoyer l'historique.

## 11. Informations légales et tag de la version (PC)
1. Remplir `frontend/src/legalInfo.js` (tout ce qui contient `[À COMPLÉTER`) :
   - éditeur : mon nom (ou la mention prévue pour un particulier), email `contact@gamebase.me`, directeur de la publication ;
   - hébergeur : **OVH SAS**, adresse et téléphone **recopiés depuis les mentions légales d'OVHcloud** ;
   - `HOSTING_COUNTRY` : `France` ;
   - `LEGAL_UPDATED` : la date de mise en ligne.
2. Vérifier qu'il ne reste rien à compléter, puis lancer les tests :
   ```bash
   grep -n "À COMPLÉTER" frontend/src/legalInfo.js     # attendu : aucune ligne
   cd frontend && npm run lint && npm test; cd ..
   ```
3. Commiter, pousser, et **attendre que la CI soit verte** sur GitHub.
4. Créer le tag de la version et le pousser :
   ```bash
   git switch main && git pull
   git tag -a v1.0.0 -m "premiere mise en ligne"
   git push origin v1.0.0
   ```
   Un tag annoté (`-a`) garde sa date et son message. Les versions suivantes : `v1.0.1` (correction), `v1.1.0` (nouveauté).

## 12. Le fichier `.env.prod`
Les secrets de production, **uniquement sur le serveur**. Ils sont **différents** de ceux du développement et de mes tests locaux.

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
- Les mots de passe sont générés sur le serveur : ils ne passent ni par mon PC, ni par Git, ni par un email.
- **Garder une copie** du contenu de `.env.prod` dans mon gestionnaire de mots de passe (pour reconstruire le serveur à l'identique). Le perdre n'empêche pas de restaurer les sauvegardes : les comptes des bases sont recréés au premier démarrage d'un nouveau serveur ; seul `JWT_SECRET` changerait, ce qui déconnecte tout le monde.
- Ne jamais commiter ce fichier (il est dans `.gitignore`), ni l'envoyer par email ou par messagerie.

## 13. Zone DNS OVH
Faire pointer `gamebase.me` vers le serveur. **Juste avant le premier déploiement** (section 14) : Caddy demande le certificat HTTPS dès son démarrage, et Let's Encrypt vérifie que le domaine pointe bien vers ce serveur.

Espace client OVHcloud : *Web Cloud → Noms de domaine → gamebase.me → Zone DNS*.

**État actuel** (zone par défaut d'OVHcloud, relevée le 30/11/2026) :
| Type | Sous-domaine | Cible | Rôle |
|---|---|---|---|
| `A` | *(vide)* | `51.91.236.255` | page d'attente d'OVH |
| `A` | `www` | `51.91.236.255` | page d'attente d'OVH |
| `AAAA` | *(vide)* | `2001:41d0:301::29` | page d'attente d'OVH (IPv6) |
| `AAAA` | `www` | `2001:41d0:301::29` | page d'attente d'OVH (IPv6) |
| `TXT` | *(vide)* | `"1|www.gamebase.me"` | marqueur de la page d'attente |
| `TXT` | `www` | `"3|welcome"` | marqueur de la page d'attente |
| `CNAME` | `ftp` | | accès FTP d'un hébergement OVH, inutilisé |
| `NS`, `MX`, `TXT` SPF, `SRV`, `CNAME` `mail`, `smtp`, `pop3`, `imap`, `autoconfig`, `autodiscover`, `ovhmo-selector-1`, `ovhmo-selector-2` | | | serveurs DNS de la zone, et email `contact@gamebase.me` (dont la signature DKIM) |

**Changements** (dans l'ordre ; bouton « … » au bout de chaque ligne → *Modifier l'entrée* ou *Supprimer l'entrée* ; *Ajouter une entrée* en haut de la liste) :
| # | Action | Type | Sous-domaine | Cible | TTL | Pourquoi |
|---|---|---|---|---|---|---|
| 1 | **Modifier** | `A` | *(vide)* = `gamebase.me` | `203.0.113.42` (IPv4 du VPS) | **300** | le site |
| 2 | **Supprimer** | `A` | `www` | `51.91.236.255` | | remplacé par le `CNAME` de l'étape 6 (un sous-domaine ne peut pas avoir à la fois un `CNAME` et un `A`) |
| 3 | **Supprimer** | `AAAA` | *(vide)* | `2001:41d0:301::29` | | sinon les visiteurs en IPv6, **et Let's Encrypt** (qui essaie l'IPv6 en premier), arriveraient sur la page d'attente : certificat refusé |
| 4 | **Supprimer** | `AAAA` | `www` | `2001:41d0:301::29` | | même raison, pour `www` |
| 5 | **Supprimer** | `TXT` | *(vide)* et `www` | `"1|www.gamebase.me"`, `"3|welcome"` | | marqueurs de la page d'attente, inutiles |
| 5 bis | **Supprimer** | `CNAME` | `ftp` | | | aucun service FTP : un nom qui ne mène à rien de voulu est à retirer |
| 6 | **Ajouter** | `CNAME` | `www` | `gamebase.me.` (avec le point final) | **300** | `www.gamebase.me` suit toujours l'adresse de `gamebase.me` ; Caddy le redirige vers `https://gamebase.me` |
| 7 | **Ajouter** | `CAA` | *(vide)* | flags `0`, tag `issue`, valeur `letsencrypt.org` | **300** | seule Let's Encrypt peut délivrer un certificat pour `gamebase.me` |
| — | **Ne pas toucher** | `NS`, `MX`, `TXT` SPF (`v=spf1…`), `SRV`, `CNAME` `mail`, `smtp`, `pop3`, `imap`, `autoconfig`, `autodiscover`, `ovhmo-selector-1`, `ovhmo-selector-2` | | | | `NS` : les serveurs DNS du domaine ; les autres : l'adresse `contact@gamebase.me` et sa signature DKIM (`ovhmo-selector-…`) doivent continuer de fonctionner |

- Le point final de `gamebase.me.` indique un nom complet. Sans lui, certaines interfaces ajoutent le domaine à la fin (`gamebase.me.gamebase.me`). Vérifier l'aperçu affiché par OVHcloud avant de valider.
- S'il existe une option « redirection web » ou un hébergement OVH lié au domaine, vérifier qu'elle ne recrée pas ses propres `A` / `AAAA`.
- **DNSSEC** reste activé : la zone est gérée par OVHcloud, qui signe automatiquement les modifications.
- **Pas d'`AAAA` vers le VPS pour l'instant** : on l'ajoutera quand l'IPv6 aura été testée (section 20).
- **TTL 300 secondes** (5 minutes) sur les enregistrements modifiés ou ajoutés : une correction se propage vite. On pourra les remonter à 3600 une fois le site stable. Les anciennes valeurs (TTL précédent) peuvent rester en mémoire chez certains visiteurs jusqu'à l'expiration de ce TTL.

**Vérifier (PC)**, après quelques minutes (parfois jusqu'à une heure) :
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
Conditions : sections 1 à 13 faites, `nslookup gamebase.me` donne l'IPv4 du VPS, tag `v1.0.0` poussé et CI verte.

**Serveur** (`~/gamebase`)
```bash
./deploy/deploy.sh v1.0.0
```
Le script vérifie le tag, `.env.prod` (droits `600`) et l'absence de modification locale, saute la sauvegarde (aucune base au premier lancement), construit les images (plusieurs minutes), démarre tout et attend les healthchecks. Attendu à la fin : `Version v1.0.0 déployée.` et les 4 services, dont `postgres`, `mongo` et `backend` en `(healthy)`.

Le certificat HTTPS : regarder les logs de Caddy.
```bash
dcp logs caddy | grep -iE "certificate obtained|error"
```
Attendu : `certificate obtained successfully` pour `gamebase.me` et `www.gamebase.me`. En cas d'erreur (DNS pas encore propagé), ne **pas** relancer en boucle : Let's Encrypt limite les essais. Vérifier `nslookup`, attendre, puis `dcp restart caddy`.

Le site répond sur `https://gamebase.me`, pour l'instant sans contenu.

## 15. Données de départ (profil `seed`)

Le back de production ne charge **jamais** de données au démarrage (profil `prod` seul). Les jeux, catégories, fiches, filtres et la tier list sont chargés **une fois, à la main**, à partir des fichiers `backend/src/main/resources/db/seed/*.json`, qui sont inclus dans l'image du back.

### Quand le lancer
- Après le **premier** déploiement.
- Plus tard, seulement si les fichiers JSON ont changé et qu'une nouvelle version a été déployée (par exemple le vrai classement de la tier list).
- Jamais dans un script de démarrage ou de déploiement : c'est une décision prise à la main.

### Commande (serveur, ou PC pour un test)
```bash
dcp run --rm -e SPRING_PROFILES_ACTIVE=prod,seed backend
```
- `run --rm` : lance un conteneur **temporaire** du back, supprimé à la fin. Le back normal continue de tourner.
- `prod,seed` : les réglages de production, plus le chargement. L'application démarre **sans serveur web**, charge les données, puis s'arrête.
- Résultat attendu, à la fin des logs :
  ```
  Seed genshin-impact: 0 categories, 0 entries
  Seed silver-palace: 5 categories, 110 entries
  ```
  puis le retour à l'invite de commande. Le code de sortie est `0` (`echo $?` juste après).

### Ce que fait le chargement
- **« Upsert »** : chaque élément est cherché par son slug, mis à jour s'il existe, créé sinon. Relancer la commande ne crée **aucun doublon** et ne change pas les ids, donc les favoris des visiteurs restent valides.
- Une fiche **modifiée depuis l'espace admin** (`updated_at` rempli) n'est **pas** écrasée : le log l'indique.
- La **tier list** et les **filtres** suivent exactement le fichier : ils sont remplacés à chaque chargement.
- **Aucun compte** n'est créé : les fichiers n'en contiennent pas.

### Si le chargement échoue
Le message d'erreur est à la fin des logs (par exemple `Tier list: entry 'xxx' not found in category 'characters'` pour un slug mal écrit dans la tier list). PostgreSQL n'a rien enregistré (une seule transaction) ; corriger le fichier, publier une nouvelle version, relancer.

## 16. Premier compte ADMIN
Procédure complète et raisons : `docs/admin.md`. En production :
1. Sur `https://gamebase.me`, créer un compte **dédié à l'administration** (adresse différente du compte personnel, mot de passe long et unique).
2. **Serveur** (`~/gamebase`) :
   ```bash
   dcp exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -v email="admin@exemple.fr"' \
     < backend/scripts/promote-admin.sql
   ```
   Attendu : une ligne avec le pseudo et `ADMIN`, puis `UPDATE 1`. Le nom d'utilisateur et la base sont lus dans le conteneur : aucun mot de passe sur la ligne de commande.
3. Se reconnecter sur le site : le lien « Admin » apparaît dans « My account ».

## 17. Sauvegardes

### Ce qui est sauvegardé
Le script `deploy/backup.sh` crée deux fichiers datés (heure UTC) :
| Fichier | Contenu | Outil |
|---|---|---|
| `gamebase-AAAA-MM-JJ_HHMM.pgdump` | toute la base PostgreSQL (comptes, fiches, favoris, tier lists, journal des admins, historique de Flyway) | `pg_dump --format=custom` (compressé) |
| `gamebase-AAAA-MM-JJ_HHMM.mongo.gz` | la base MongoDB gamebase (détails des fiches) | `mongodump --archive --gzip` |

- Les commandes tournent **dans** les conteneurs (`docker compose exec`) : rien à installer, aucun port de base ouvert.
- Les fichiers sont écrits dans `~/backups` (droits `600`, lisibles par `deploy` seul), d'abord sous un nom provisoire `.part`, renommés seulement à la fin : une sauvegarde interrompue ne peut pas passer pour complète.
- Les sauvegardes de **plus de 14 jours** sont supprimées à chaque passage. C'est la durée annoncée dans la Privacy Policy.
- Une ligne par passage dans `~/backups/backup.log` (`OK` avec la taille des fichiers, ou `ECHEC`). Ni mot de passe, ni contenu.
- Les images (`frontend/public/images/`) ne sont pas sauvegardées ici : elles sont dans Git.
- `deploy/deploy.sh` lance aussi une sauvegarde **avant chaque déploiement**.

### Lancer une sauvegarde à la main
```bash
./deploy/backup.sh
ls -l ~/backups
tail -n 3 ~/backups/backup.log
```
Attendu : `Sauvegarde terminée :` suivi des deux chemins, deux fichiers non vides en `-rw-------`, et une ligne `OK` dans le journal.

### Sauvegarde automatique chaque nuit (`cron`)
**Serveur**
```bash
crontab -e
```
(La première fois, choisir l'éditeur `nano`.) Ajouter à la fin :
```
# Sauvegarde des bases de Gamebase chaque nuit à 2 h 30 (heure du serveur : UTC)
30 2 * * * /home/deploy/gamebase/deploy/backup.sh >> /home/deploy/backups/cron.log 2>&1
```
Enregistrer (`Ctrl+O`, `Entrée`, `Ctrl+X`), puis vérifier : `crontab -l`.
- Les 5 champs : minute (30), heure (2), jour du mois, mois, jour de la semaine (`*` = tous).
- 2 h 30 : avant la purge du journal des admins (3 h) et le redémarrage éventuel des mises à jour (4 h 30).
- `cron.log` reçoit les messages du script et ses erreurs éventuelles.
- **Le lendemain** : `tail -n 3 ~/backups/backup.log` doit montrer une ligne `OK` vers 02:30.

## 18. Copie des sauvegardes sur mon PC

Une sauvegarde rangée sur le même disque que les bases disparaît avec lui (panne, piratage, erreur chez l'hébergeur). Une fois par semaine, je rapatrie les sauvegardes sur mon PC.

### ⚠️ Ces fichiers contiennent des données personnelles
Emails, hashs des mots de passe, pseudos, favoris des visiteurs, journal des admins. Ils sont soumis au RGPD comme la base elle-même (sécurité, article 32 ; durée de conservation annoncée, article 5). Règles :
1. **Disque chiffré par BitLocker.** Vérifier dans Windows : *Paramètres → Confidentialité et sécurité → Chiffrement de l'appareil* (ou *Panneau de configuration → Chiffrement de lecteur BitLocker*) que le lecteur `C:` est **activé**. Sans chiffrement, un PC volé ou un disque jeté donne accès aux données.
2. **Dossier protégé** : `C:\Users\<moi>\Sauvegardes-gamebase` (en Git Bash : `~/Sauvegardes-gamebase`). Un dossier de mon profil Windows n'est lisible que par mon compte et les administrateurs, au contraire d'un dossier à la racine d'un disque (`D:\…`), lisible par tous les comptes du PC.
3. **Jamais dans un dossier synchronisé avec un cloud** (OneDrive, Google Drive, Dropbox…) : la copie partirait chez un autre hébergeur, peut-être hors de l'Union européenne, sans que la Privacy Policy le dise. Attention : OneDrive synchronise souvent **Bureau, Documents et Images** sans qu'on l'ait remarqué. Le dossier proposé est à côté, pas dedans. Vérifier qu'il n'a pas d'icône de nuage dans l'Explorateur.
4. **Même durée qu'en production : 14 jours au plus**, comptés depuis la date de la sauvegarde (pas depuis la copie). La commande ci-dessous supprime les plus anciennes.
5. Ne jamais envoyer ces fichiers par email, ni les mettre sur une clé USB non chiffrée.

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
À faire après le premier déploiement, et à refaire après un changement de configuration.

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
- cadenas valide (certificat Let's Encrypt) ; pages, fiches, tier list ; version téléphone ;
- inscription, connexion, favori ; outils de développement → *Application → Cookies* : `access_token` en *Secure*, *HttpOnly*, *Strict* ;
- *Console* : aucune erreur « Content-Security-Policy », sur chaque type de page (accueil, liste, fiche, tier list, login, compte, admin) ;
- Legal notice et Privacy Policy : plus aucun `[À COMPLÉTER`.

**Serveur** : la vraie IP dans les logs. Se tromper une fois de mot de passe depuis le navigateur, puis :
```bash
dcp logs backend | grep -i "login" | tail -n 3
```
Attendu : l'adresse IP publique de ma connexion (visible sur un site comme « quel est mon IP »), **jamais** `172.30.0.x`.

**Tests externes** (navigateur, faits par moi) :
- **SSL Labs** (`ssllabs.com/ssltest`) : note **A** au moins ;
- **securityheaders.com** : note **A** au moins ;
- **Lighthouse** (Chrome, mode mobile) sur 5 pages, rapports rangés dans `docs/audits/production/`.

## 20. Après 24 heures : HSTS un an (et IPv6)
Si tout fonctionne depuis 24 heures en HTTPS :

**Serveur** (`~/gamebase`)
```bash
sed -i 's/^HSTS_MAX_AGE=.*/HSTS_MAX_AGE=31536000/' .env.prod
grep HSTS .env.prod                     # HSTS_MAX_AGE=31536000
dcp up -d caddy                         # recrée Caddy avec la nouvelle valeur
curl -sI https://gamebase.me | grep -i strict-transport   # max-age=31536000
```
Pas de `preload` : l'inscription dans la liste des navigateurs est très difficile à annuler.

**IPv6 (facultatif)** : vérifier que le VPS a une adresse IPv6 (`ip -6 addr show scope global`), que `ufw status` montre les règles en `(v6)`, puis ajouter dans la zone OVH un `AAAA` sur *(vide)* vers cette adresse. Tester depuis un réseau IPv6 : `curl -6 -sI https://gamebase.me`. Si ça ne répond pas, supprimer l'`AAAA`.

## 21. Mettre à jour le site, revenir en arrière
**PC** : changements commités, poussés, **CI verte**, puis un nouveau tag :
```bash
git switch main && git pull
git tag -a v1.0.1 -m "description courte"
git push origin v1.0.1
```
**Serveur** (`~/gamebase`)
```bash
./deploy/deploy.sh v1.0.1
```
Le script sauvegarde d'abord les bases, puis construit et redémarre. À la fin, il affiche la commande de retour arrière.

**Retour arrière** : `./deploy/deploy.sh v1.0.0` (le tag précédent). **Si la nouvelle version contenait une migration Flyway**, l'ancienne version refusera de démarrer avec la base modifiée : restaurer alors la sauvegarde faite juste avant le déploiement (section 22), puis redéployer l'ancien tag.
Historique des déploiements : `cat ~/deploy.log` (date, version d'avant, version déployée, `OK` ou `ECHEC`).

## 22. Restaurer une sauvegarde

À utiliser après une perte de données (erreur grave, base abîmée, nouveau serveur). **Les données actuelles sont remplacées** par celles de la sauvegarde : tout ce qui a été écrit depuis est perdu.

### Commande (serveur, ou PC pour un test)
```bash
./deploy/restore.sh ~/backups/gamebase-AAAA-MM-JJ_HHMM.pgdump ~/backups/gamebase-AAAA-MM-JJ_HHMM.mongo.gz
```
Le script demande de taper `RESTAURER`, puis :
1. arrête Caddy et le back (le site est indisponible pendant la restauration) ;
2. restaure PostgreSQL en **une seule transaction** (en cas d'erreur, rien n'est changé) ;
3. restaure MongoDB (collections remplacées) ;
4. redémarre tout et attend que le back soit `healthy`.

Sur un **nouveau serveur** : faire les sections 1 à 14, copier les deux fichiers sur le serveur (`scp -p ~/Sauvegardes-gamebase/gamebase-… gamebase:backups/`), puis lancer le script. Ne **pas** lancer le chargement des données de départ avant : la sauvegarde contient déjà tout.

### Vérifications après une restauration
```bash
# Nombre de lignes dans les tables principales : à comparer avec les valeurs d'avant
dcp exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM entries) AS entries, (SELECT count(*) FROM favorites) AS favorites, (SELECT count(*) FROM audit_events) AS audit;"'
# Nombre de documents MongoDB
dcp exec mongo sh -c 'mongosh -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --quiet "$MONGO_INITDB_DATABASE" --eval "db.entry_details.countDocuments()"'
dcp ps
```
Puis dans le navigateur : une fiche avec son détail (Cinderella), connexion avec un compte existant, et la section « Data consistency » de `/admin` sans document orphelin.

### Tests de restauration réalisés
| Date | Où | Sauvegarde | Résultat |
|---|---|---|---|
| 2026-11-30 (5e) | pile de production sur mon PC : volumes supprimés (`dcp down -v`), pile relancée vide, puis restauration | sauvegarde locale du même jour (`backup.sh`) | **réussie**. Confirmation testée : « non » → annulé, rien modifié ; « RESTAURER » → restauration complète. Mêmes nombres avant et après (users 1, entries 110, favorites 1, documents MongoDB 21) ; connexion avec le compte existant et son favori ; fiche Cinderella avec son détail ; contrôle de cohérence : 0 orphelin |
| *(à faire après la mise en ligne)* | PC, à partir d'une vraie sauvegarde du serveur | | |

## 23. Entretien mensuel
| Quoi | Commande (serveur, sauf mention) |
|---|---|
| Mettre à jour Docker et le reste du système | `sudo apt update && sudo apt upgrade` (les conteneurs redémarrent si Docker est mis à jour : à faire à une heure creuse) |
| Place sur le disque | `df -h /` (alerte au-delà de 80 %) ; `docker system df` ; nettoyer les vieilles images : `docker image prune -f` |
| Logs | `journalctl --disk-usage` ; plus vieille ligne : `journalctl --output=short-iso \| head -n 1` (moins de 6 mois) |
| Sauvegardes | `tail -n 7 ~/backups/backup.log` : une ligne `OK` par nuit ; copie sur le PC (section 18) |
| Comptes ADMIN | `docs/admin.md`, « Voir les comptes ADMIN » |
| Dépendances | pull requests de Dependabot sur GitHub (fusionner si la CI est verte), puis nouveau tag et déploiement |
| Tentatives SSH | `journalctl -u ssh --since "7 days ago" \| grep -c "Invalid user"` : beaucoup d'essais, tous refusés, c'est normal |

---

## Annexe : plan B Scaleway (DEV1-M, Paris)
Si le VPS-1 d'OVHcloud n'est pas disponible. La procédure est la même, avec ces différences :
- **Commande** : *Instances → Create Instance*, zone **PAR** (Paris), type **DEV1-M** (3 vCPU, 4 Go, environ 14,74 € par mois **sans le disque ni l'IPv4**, [tarifs Scaleway](https://www.scaleway.com/en/pricing/virtual-instances-pricing/)), image **Debian 13**. Ajouter un disque d'au moins 40 Go et une **IPv4 publique** (« flexible IP »), facturés à part : vérifier le total avant de valider. Clé SSH : à ajouter dans *Project → SSH keys* **avant** de créer l'instance.
- **Première connexion** : l'utilisateur est en général `root` (`ssh -i ~/.ssh/gamebase_ed25519 root@IP`). Les sections 3 et 4 s'appliquent pareil (création de `deploy`, puis `PermitRootLogin no`), avec `~/.ssh/authorized_keys` de root dans la commande de copie de la clé (`sudo` inutile en root).
- **Pare-feu** : Scaleway a aussi des « security groups » (pare-feu devant l'instance). Les laisser ouverts sur 22, 80 et 443 (TCP) et 443 (UDP), et garder `ufw` comme sur OVHcloud.
- **DNS** : le domaine reste chez OVHcloud ; seule l'IPv4 de la section 13 change.
- **`legalInfo.js`** : hébergeur **Scaleway SAS** (adresse et téléphone recopiés depuis ses mentions légales), pays France.
- **Console de secours** : dans la console Scaleway (*Instance → Console*).
