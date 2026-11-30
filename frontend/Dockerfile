# Image Docker du front ET du serveur web (étape 5d), en deux étapes.
# Étape 1 : Node construit le site (npm run build -> dossier dist/ : HTML, JS, CSS, images, police).
# Étape 2 : Caddy sert ces fichiers, transmet /api/* au back et gère le HTTPS. Node n'est pas dans
# l'image finale : en production, le front n'est qu'un ensemble de fichiers.

# ---------- Étape 1 : build ----------
FROM node:26-alpine AS build
WORKDIR /build

# package.json et package-lock.json d'abord : tant qu'ils ne changent pas, Docker réutilise
# l'installation des dépendances déjà faite (cache), même si le code change.
COPY package.json package-lock.json ./
# npm ci : installe exactement les versions de package-lock.json, comme dans la CI
RUN npm ci

COPY . .
RUN npm run build

# ---------- Étape 2 : Caddy ----------
FROM caddy:2-alpine

# La configuration de Caddy (HTTPS, en-têtes de sécurité, proxy vers le back)
COPY Caddyfile /etc/caddy/Caddyfile
# Le site construit, dans le dossier servi par Caddy
COPY --from=build /build/dist /srv

# L'image officielle lance déjà : caddy run --config /etc/caddy/Caddyfile
