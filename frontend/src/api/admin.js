import { sendJson } from './client.js'
import { entriesPath } from './games.js'

// API admin. C'est le back qui protège (401 / 403), pas ce fichier.

// les 50 derniers événements
export const AUDIT_PATH = '/admin/audit'

export const CONSISTENCY_PATH = '/admin/consistency'

export function adminEntriesPath(gameSlug, categorySlug) {
  return `/admin${entriesPath(gameSlug, categorySlug)}`
}

// encodeURIComponent : un slug bizarre ne casse pas l'URL
export function adminEntryPath(gameSlug, categorySlug, entrySlug) {
  return `${adminEntriesPath(gameSlug, categorySlug)}/${encodeURIComponent(entrySlug)}`
}

export function createEntry(gameSlug, categorySlug, body) {
  return sendJson('POST', adminEntriesPath(gameSlug, categorySlug), body)
}

// 409 si la fiche a changé depuis l'ouverture du formulaire
export function updateEntry(gameSlug, categorySlug, entrySlug, body) {
  return sendJson('PUT', adminEntryPath(gameSlug, categorySlug, entrySlug), body)
}

export function deleteEntry(gameSlug, categorySlug, entrySlug) {
  return sendJson('DELETE', adminEntryPath(gameSlug, categorySlug, entrySlug))
}
