import { sendJson } from './client.js'

// Appels de l'API des comptes (étape 3). Les réponses d'erreur arrivent en ApiError (client.js).

// GET /api/me : l'utilisateur connecté, ou une erreur 401 pour un visiteur
export const ME_PATH = '/me'

// POST /api/auth/login -> l'utilisateur connecté ; le back pose le cookie du token
export function login(email, password) {
  return sendJson('POST', '/auth/login', { email, password })
}

// POST /api/auth/register -> { message }. Ne connecte pas : il faut ensuite se connecter.
export function register({ username, email, password, acceptTerms }) {
  return sendJson('POST', '/auth/register', { username, email, password, acceptTerms })
}

// POST /api/auth/logout -> rien (204) ; le back supprime le cookie du token
export function logout() {
  return sendJson('POST', '/auth/logout')
}

// PUT /api/me/password -> rien (204). Le back pose un nouveau cookie : cet appareil reste connecté,
// les autres sont déconnectés.
export function changePassword(currentPassword, newPassword) {
  return sendJson('PUT', '/me/password', { currentPassword, newPassword })
}

// DELETE /api/me -> rien (204) ; le compte et ses favoris sont supprimés, le cookie aussi.
// Le mot de passe va dans le corps de la requête, jamais dans l'adresse (qui finit dans les logs).
export function deleteAccount(password) {
  return sendJson('DELETE', '/me', { password })
}
