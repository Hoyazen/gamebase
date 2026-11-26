import { sendJson } from './client.js'

// Appels de l'API des favoris de l'utilisateur connecté (étape 3c).
// L'utilisateur n'apparaît jamais dans l'adresse : le back le lit dans le token du cookie.

// GET /api/me/favorites : tous les favoris, triés par jeu, catégorie, rareté puis nom
export const FAVORITES_PATH = '/me/favorites'

// /api/me/favorites/{game}/{category}/{slug} : un favori (GET : { favorite }, PUT : ajoute, DELETE : retire)
// encodeURIComponent : un caractère spécial dans un slug ne peut pas casser l'URL
export function favoritePath(gameSlug, categorySlug, entrySlug) {
  return `${FAVORITES_PATH}/${[gameSlug, categorySlug, entrySlug].map(encodeURIComponent).join('/')}`
}

// PUT : ajoute (rien ne change si c'est déjà un favori)
export function addFavorite(gameSlug, categorySlug, entrySlug) {
  return sendJson('PUT', favoritePath(gameSlug, categorySlug, entrySlug))
}

// DELETE : retire (rien ne change si ce n'était pas un favori)
export function removeFavorite(gameSlug, categorySlug, entrySlug) {
  return sendJson('DELETE', favoritePath(gameSlug, categorySlug, entrySlug))
}
