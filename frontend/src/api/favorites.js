import { sendJson } from './client.js'

// Favoris de l'utilisateur connecté : il n'est jamais dans l'URL, le back le lit dans le token.

export const FAVORITES_PATH = '/me/favorites'

// GET : { favorite }, PUT : ajoute, DELETE : retire
export function favoritePath(gameSlug, categorySlug, entrySlug) {
  return `${FAVORITES_PATH}/${[gameSlug, categorySlug, entrySlug].map(encodeURIComponent).join('/')}`
}

// rien ne change si c'est déjà un favori
export function addFavorite(gameSlug, categorySlug, entrySlug) {
  return sendJson('PUT', favoritePath(gameSlug, categorySlug, entrySlug))
}

// rien ne change si ce n'était pas un favori
export function removeFavorite(gameSlug, categorySlug, entrySlug) {
  return sendJson('DELETE', favoritePath(gameSlug, categorySlug, entrySlug))
}
