import { gamePath } from './games.js'
import { useApiData } from './useApiData.js'

// Charge un jeu (GET /api/games/{game}, la route publique de la page du jeu) et trouve une de ses catégories.
// Utilisé par les pages de l'espace admin, qui sont dans SiteLayout et n'ont donc pas le jeu
// déjà chargé par GameLayout.
// Renvoie { game, category, loading, error, notFound } :
//   notFound : le jeu n'existe pas (404 de l'API, ou jeu « Coming soon ») ou n'a pas cette catégorie
//   error    : une autre erreur (back injoignable, 500)
export function useGameCategory(gameSlug, categorySlug) {
  const { data: game, error, loading } = useApiData(gamePath(gameSlug))
  const category = game?.categories.find((item) => item.slug === categorySlug) ?? null
  const notFound = error?.status === 404 || (game !== null && category === null)

  return { game, category, loading, notFound, error: notFound ? null : error }
}
