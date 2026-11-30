import { sendJson } from './client.js'
import { entriesPath } from './games.js'

// Appels de l'API d'administration des fiches (étape 4b côté back), réservés au rôle ADMIN.
// Le back répond 401 à un visiteur et 403 à un USER : c'est lui qui protège, pas ce fichier.
// Les écritures passent par sendJson, qui ajoute le token CSRF.

// GET /api/admin/audit : les 50 derniers événements du journal, du plus récent au plus ancien (4d)
export const AUDIT_PATH = '/admin/audit'

// GET /api/admin/consistency : documents MongoDB sans fiche, fiches sans document MongoDB (4e)
export const CONSISTENCY_PATH = '/admin/consistency'

// /api/admin/games/{game}/{category} : POST crée une fiche dans la catégorie
export function adminEntriesPath(gameSlug, categorySlug) {
  return `/admin${entriesPath(gameSlug, categorySlug)}`
}

// /api/admin/games/{game}/{category}/{slug} : GET (la fiche à modifier, avec sa version), PUT, DELETE
// encodeURIComponent : un caractère spécial dans un slug ne peut pas casser l'URL
export function adminEntryPath(gameSlug, categorySlug, entrySlug) {
  return `${adminEntriesPath(gameSlug, categorySlug)}/${encodeURIComponent(entrySlug)}`
}

// POST : 201 avec la fiche créée ; 400 (champs), 404, 409 (slug déjà pris)
export function createEntry(gameSlug, categorySlug, body) {
  return sendJson('POST', adminEntriesPath(gameSlug, categorySlug), body)
}

// PUT : 200 avec la fiche modifiée ; 409 si la fiche a changé depuis l'ouverture du formulaire (version)
export function updateEntry(gameSlug, categorySlug, entrySlug, body) {
  return sendJson('PUT', adminEntryPath(gameSlug, categorySlug, entrySlug), body)
}

// DELETE : 204 (la fiche disparaît aussi des favoris et des tier lists)
export function deleteEntry(gameSlug, categorySlug, entrySlug) {
  return sendJson('DELETE', adminEntryPath(gameSlug, categorySlug, entrySlug))
}
