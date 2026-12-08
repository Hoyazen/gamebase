import { sendJson } from './client.js'

// 401 pour un visiteur
export const ME_PATH = '/me'

// le back pose le cookie
export function login(email, password) {
  return sendJson('POST', '/auth/login', { email, password })
}

// ne connecte pas
export function register({ username, email, password, acceptTerms }) {
  return sendJson('POST', '/auth/register', { username, email, password, acceptTerms })
}

export function logout() {
  return sendJson('POST', '/auth/logout')
}

// le back pose un nouveau cookie, les autres appareils sont déconnectés
export function changePassword(currentPassword, newPassword) {
  return sendJson('PUT', '/me/password', { currentPassword, newPassword })
}

// mot de passe dans le corps, jamais dans l'URL
export function deleteAccount(password) {
  return sendJson('DELETE', '/me', { password })
}
