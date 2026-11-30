# Déploiement de Gamebase

Procédure pas à pas pour mettre Gamebase en production et l'entretenir.
**État** : les parties « Données de départ », « Sauvegardes » et « Restauration » sont écrites (étape 5e) et testées sur la pile de production lancée sur mon PC. La location du serveur, sa sécurisation, le DNS et le premier déploiement seront ajoutés à l'étape 5f.

Conventions :
- **PC** : commandes à taper dans **Git Bash**, sous Windows.
- **Serveur** : commandes à taper dans le terminal du serveur (connexion SSH), avec l'utilisateur `deploy`, depuis le dossier du projet (`~/gamebase`).
- Toutes les commandes Docker de production passent par le même fichier et les mêmes variables. Pour les raccourcir :
  ```bash
  alias dcp='docker compose -f docker-compose.prod.yml --env-file .env.prod'
  ```
  Cet alias n'existe que dans le terminal où il a été tapé. Sur le serveur, l'ajouter à la fin de `~/.bashrc` pour l'avoir à chaque connexion.

---

## Données de départ (profil `seed`)

Le back de production ne charge **jamais** de données au démarrage (profil `prod` seul). Les jeux, catégories, fiches, filtres et la tier list sont chargés **une fois, à la main**, à partir des fichiers `backend/src/main/resources/db/seed/*.json`, qui sont inclus dans l'image du back.

### Quand le lancer
- Après le **premier** démarrage de la pile de production.
- Plus tard, seulement si les fichiers JSON ont changé et qu'une nouvelle version a été déployée (par exemple le classement de la tier list).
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
- **Aucun compte** n'est créé : les fichiers n'en contiennent pas. Le premier admin est créé comme indiqué dans `docs/admin.md`.

### Si le chargement échoue
Le message d'erreur est à la fin des logs (par exemple `Tier list: entry 'xxx' not found in category 'characters'` pour un slug mal écrit dans la tier list). PostgreSQL n'a rien enregistré (une seule transaction) ; corriger le fichier, redéployer, relancer.

---

## Sauvegardes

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

### Lancer une sauvegarde à la main (serveur, ou PC pour un test)
```bash
./deploy/backup.sh
ls -l ~/backups
tail -n 3 ~/backups/backup.log
```
Résultat attendu : `Sauvegarde terminée :` suivi des deux chemins, deux fichiers non vides en `-rw-------`, et une ligne `OK` dans le journal.

### Sauvegarde automatique chaque nuit
*(mise en place à l'étape 5f, avec `cron` sur le serveur)*

---

## Copie des sauvegardes sur mon PC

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
# -p : garde la date d'origine des fichiers (date de la sauvegarde sur le serveur), utilisée par la suppression
scp -p 'deploy@gamebase.me:backups/gamebase-*' ~/Sauvegardes-gamebase/
# Supprime les copies de plus de 14 jours
find ~/Sauvegardes-gamebase -name 'gamebase-*' -mtime +14 -delete
ls -l ~/Sauvegardes-gamebase
```

---

## Restaurer une sauvegarde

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

Sur un **nouveau serveur** : installer et lancer d'abord la pile vide (les comptes `gamebase_app` sont alors créés), copier les deux fichiers sur le serveur (`scp`), puis lancer le script. Ne **pas** lancer le chargement des données de départ avant : la sauvegarde contient déjà tout.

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
| *(5f)* | PC, à partir d'une vraie sauvegarde du serveur | | |
