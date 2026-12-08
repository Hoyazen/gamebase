// Seul endroit qui appelle fetch. Le token est dans un cookie HttpOnly : le front ne le voit jamais,
// le navigateur l'envoie tout seul (même origine grâce au proxy de Vite).

// noms choisis par Spring Security
const CSRF_COOKIE = 'XSRF-TOKEN'
const CSRF_HEADER = 'X-XSRF-TOKEN'

// status pour réagir selon le cas, errors : erreurs par champ d'un 400 ({} sinon)
export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

// Le back renvoie du ProblemDetail : { status, title, detail, errors? }
async function toApiError(response) {
  let message = `Request failed with status ${response.status}`
  let errors = {}
  try {
    const problem = await response.json()
    if (problem.detail) message = problem.detail
    if (problem.errors) errors = problem.errors
  } catch {
    // pas de JSON (back arrêté…) : message par défaut
  }
  return new ApiError(response.status, message, errors)
}

// signal : annule la requête si on change de page
export async function getJson(path, { signal } = {}) {
  const response = await fetch(`/api${path}`, {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw await toApiError(response)
  }
  return response.json()
}

// le cookie du token est HttpOnly, il n'apparaît jamais ici
function readCookie(name) {
  const prefix = `${name}=`
  const cookie = document.cookie.split('; ').find((part) => part.startsWith(prefix))
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : null
}

// Pas encore de cookie : on demande au back de le poser
async function csrfToken() {
  const token = readCookie(CSRF_COOKIE)
  if (token) return token
  await fetch('/api/auth/csrf', { headers: { Accept: 'application/json' } })
  return readCookie(CSRF_COOKIE)
}

// POST, PUT, DELETE avec le token CSRF dans X-XSRF-TOKEN (un autre site ne peut pas l'écrire).
// Renvoie null pour un 204.
export async function sendJson(method, path, body) {
  const headers = { Accept: 'application/json', [CSRF_HEADER]: (await csrfToken()) ?? '' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (!response.ok) {
    throw await toApiError(response)
  }
  return response.status === 204 ? null : response.json()
}
