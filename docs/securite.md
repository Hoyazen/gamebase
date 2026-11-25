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
| Le jeu d'essai (`DevDataSeeder`) n'existe qu'en profil `dev` (`@Profile("dev")`) : il ne peut pas écrire de données d'essai dans une base de production, ni y écraser des données existantes. | A05 Security Misconfiguration |
