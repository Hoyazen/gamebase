# Front et serveur web : Node construit le site, puis Caddy le sert (Node n'est pas dans l'image finale).

# ---------- Étape 1 : build ----------
FROM node:26-alpine AS build
WORKDIR /build

# dépendances en cache tant que package*.json ne change pas
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---------- Étape 2 : Caddy ----------
FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /build/dist /srv

# l'image lance déjà caddy run --config /etc/caddy/Caddyfile
