import { ApiError } from './api/client.js'

// erreur qui ne vient pas de la saisie (back arrêté, 500…)
export const GENERIC_ERROR = 'Something went wrong. Please try again later.'

// Erreur de l'API -> erreurs de formulaire : par champ pour un 400, sous conflictField pour un 409,
// message du back pour les autres 4xx, message général sinon.
export function formErrorState(error, conflictField) {
  if (!(error instanceof ApiError) || error.status >= 500) {
    return { errors: {}, message: GENERIC_ERROR }
  }
  if (error.status === 400 && Object.keys(error.errors).length > 0) {
    return { errors: error.errors, message: null }
  }
  if (error.status === 409 && conflictField) {
    return { errors: { [conflictField]: error.message }, message: null }
  }
  return { errors: {}, message: error.message }
}
