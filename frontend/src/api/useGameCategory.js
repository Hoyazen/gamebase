import { gamePath } from './games.js'
import { useApiData } from './useApiData.js'

// Jeu et catégorie pour les pages admin (hors GameLayout).
// notFound : jeu ou catégorie absent ; error : autre erreur.
export function useGameCategory(gameSlug, categorySlug) {
  const { data: game, error, loading } = useApiData(gamePath(gameSlug))
  const category = game?.categories.find((item) => item.slug === categorySlug) ?? null
  const notFound = error?.status === 404 || (game !== null && category === null)

  return { game, category, loading, notFound, error: notFound ? null : error }
}
