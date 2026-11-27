import { ApiError } from './api/client.js'

// Message quand l'erreur ne vient pas des données saisies (back arrêté, erreur 500...)
export const GENERIC_ERROR = 'Something went wrong. Please try again later.'

// Transforme une erreur de l'API en erreurs à afficher dans un formulaire :
//   400 avec des champs -> un message sous chaque champ (mot de passe trop court, mot de passe actuel faux...) ;
//   409 (pseudo déjà pris) -> un message sous le champ conflictField ;
//   autre erreur du client (401 mauvais identifiants, 429 trop d'essais) -> le message du back ;
//   le reste -> un message général, sans détail technique.
// Partagée par les formulaires de connexion et ceux de la page du compte.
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
