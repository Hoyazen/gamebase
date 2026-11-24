# Sécurité

Chaque ligne indique ce qui est fait et contre quelle faille (référence OWASP Top 10 2021).

| Mesure | Faille visée |
|---|---|
| Les mots de passe des bases sont dans `.env`, qui est exclu de Git par `.gitignore`. Seul `.env.example`, sans vrais secrets, est commité. | A05 Security Misconfiguration et A07 Identification and Authentication Failures (identifiants écrits en dur, CWE-798) |
| Les ports PostgreSQL et MongoDB ne sont ouverts que sur `127.0.0.1` dans `docker-compose.yml`, donc les bases ne sont pas joignables depuis le réseau. | A05 Security Misconfiguration |
