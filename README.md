# Gamebase

[![CI](https://github.com/Hoyazen/gamebase/actions/workflows/ci.yml/badge.svg)](https://github.com/Hoyazen/gamebase/actions/workflows/ci.yml)

Site d'informations multi-jeux (personnages, armes, builds, tier lists, guides), à l'adresse [gamebase.me](https://gamebase.me). Premier jeu : **Silver Palace**. Site en anglais pour la V1.

## Stack
| Partie | Outils |
|---|---|
| Back | Java 21, Spring Boot 4, Spring Security, Spring Data JPA et MongoDB, Bean Validation, Flyway |
| Bases | PostgreSQL 17 (données relationnelles), MongoDB 8 (fiches détaillées) |
| Front | React, Vite, React Router, CSS |
| Tests | JUnit 5, Mockito, MockMvc ; Vitest, React Testing Library |
| CI | GitHub Actions (tests back et front, lint, audit des dépendances, build), Dependabot |

## Lancer le projet en local
Prérequis : Docker Desktop, Java 21, Node.js. Commandes pour Git Bash, depuis la racine du projet.

```bash
# 1. Variables d'environnement : copier le modèle, puis remplacer chaque "change-me"
cp .env.example .env

# 2. Bases de développement
docker compose up -d

# 3. Back, avec le jeu d'essai (profil dev) : http://localhost:8080
cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# 4. Front, dans un autre terminal : http://localhost:5173
cd frontend && npm install && npm run dev
```

## Lancer les tests
```bash
# Back : les tests utilisent des bases de TEST séparées, jamais celles du développement
docker compose --profile test up -d
cd backend && ./mvnw test

# Front
cd frontend && npm run lint && npm test
```

## Documentation
Le dossier `docs/` contient le journal du projet, les mesures de sécurité (`securite.md`), l'administration (`admin.md`) et les plans de chaque étape.
