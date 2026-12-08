// Chemins de l'API des jeux. encodeURIComponent : un slug bizarre ne casse pas l'URL.

export const GAMES_PATH = '/games'

export function gamePath(gameSlug) {
  return `/games/${encodeURIComponent(gameSlug)}`
}

export function tierListPath(gameSlug) {
  return `${gamePath(gameSlug)}/tier-list`
}

export function entriesPath(gameSlug, categorySlug) {
  return `${gamePath(gameSlug)}/${encodeURIComponent(categorySlug)}`
}

export function entryPath(gameSlug, categorySlug, entrySlug) {
  return `${entriesPath(gameSlug, categorySlug)}/${encodeURIComponent(entrySlug)}`
}
