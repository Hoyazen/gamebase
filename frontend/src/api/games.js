// Chemins des routes de l'API sur les jeux (à passer à useApiData ou getJson).
// encodeURIComponent : un caractère spécial dans un slug ne peut pas casser l'URL.

// GET /api/games/{game} : le jeu, ses catégories et son dernier personnage
export function gamePath(gameSlug) {
  return `/games/${encodeURIComponent(gameSlug)}`
}

// GET /api/games/{game}/{category} : les fiches d'une catégorie (triées par rareté puis par nom)
export function entriesPath(gameSlug, categorySlug) {
  return `${gamePath(gameSlug)}/${encodeURIComponent(categorySlug)}`
}
