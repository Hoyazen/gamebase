// Chemins des routes de l'API sur les jeux (à passer à useApiData ou getJson).
// encodeURIComponent : un caractère spécial dans un slug ne peut pas casser l'URL.

// GET /api/games : tous les jeux (disponibles d'abord, puis « Coming soon »), pour l'accueil de Gamebase
export const GAMES_PATH = '/games'

// GET /api/games/{game} : le jeu, ses catégories et son dernier personnage
export function gamePath(gameSlug) {
  return `/games/${encodeURIComponent(gameSlug)}`
}

// GET /api/games/{game}/tier-list : la tier list du jeu (tiers du meilleur au moins bon)
export function tierListPath(gameSlug) {
  return `${gamePath(gameSlug)}/tier-list`
}

// GET /api/games/{game}/{category} : les fiches d'une catégorie (triées par rareté puis par nom)
export function entriesPath(gameSlug, categorySlug) {
  return `${gamePath(gameSlug)}/${encodeURIComponent(categorySlug)}`
}

// GET /api/games/{game}/{category}/{slug} : une fiche complète (PostgreSQL + détail MongoDB dans data)
export function entryPath(gameSlug, categorySlug, entrySlug) {
  return `${entriesPath(gameSlug, categorySlug)}/${encodeURIComponent(entrySlug)}`
}
