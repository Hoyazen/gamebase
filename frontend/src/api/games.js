// Fonctions qui appellent les routes de l'API sur les jeux.
import { getJson } from './client.js'

// GET /api/games/{game} : le jeu, ses catégories et son dernier personnage.
// encodeURIComponent : un caractère spécial dans le slug ne peut pas casser l'URL.
export function getGame(gameSlug, options) {
  return getJson(`/games/${encodeURIComponent(gameSlug)}`, options)
}
