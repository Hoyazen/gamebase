// Seul endroit du front qui appelle fetch : toutes les fonctions de api/ passent par getJson ou sendJson.
//
// En développement, "/api/..." est transmis au back (localhost:8080) par le proxy de Vite
// (voir vite.config.js) : le navigateur ne parle qu'à un seul serveur, donc pas de CORS.
//
// Connexion : le token est dans un cookie HttpOnly posé par le back. Le front ne le voit jamais
// (ni ici, ni dans le localStorage) : le navigateur l'envoie tout seul avec chaque requête vers /api,
// parce que c'est la même origine (option credentials: 'same-origin', la valeur par défaut de fetch).

// Noms choisis par Spring Security pour la protection CSRF
const CSRF_COOKIE = 'XSRF-TOKEN'
const CSRF_HEADER = 'X-XSRF-TOKEN'

// Erreur renvoyée quand l'API répond avec un code d'erreur (404, 400, 500...).
// status permet aux pages de réagir selon le cas (afficher la page 404, un message...).
// errors : les erreurs par champ d'une réponse 400 ({ password: "must be at least 12 characters" }),
// un objet vide sinon.
export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

// Transforme une réponse d'erreur en ApiError.
// Le back renvoie ses erreurs au format ProblemDetail : { status, title, detail, errors? }
async function toApiError(response) {
  let message = `Request failed with status ${response.status}`
  let errors = {}
  try {
    const problem = await response.json()
    if (problem.detail) message = problem.detail
    if (problem.errors) errors = problem.errors
  } catch {
    // Corps vide ou pas en JSON (par exemple si le back est arrêté) : on garde le message par défaut
  }
  return new ApiError(response.status, message, errors)
}

// Appelle GET /api<path> et renvoie le JSON de la réponse.
// signal (facultatif) : permet d'annuler la requête si la page change avant la réponse.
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

// Lit la valeur d'un cookie lisible par JavaScript (document.cookie : "a=1; XSRF-TOKEN=abc").
// Le cookie du token, lui, est HttpOnly : il n'apparaît jamais dans document.cookie.
function readCookie(name) {
  const prefix = `${name}=`
  const cookie = document.cookie.split('; ').find((part) => part.startsWith(prefix))
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : null
}

// Token CSRF : lu dans le cookie XSRF-TOKEN. S'il n'existe pas encore (première visite),
// GET /api/auth/csrf demande au back de le poser, puis on le relit.
async function csrfToken() {
  const token = readCookie(CSRF_COOKIE)
  if (token) return token
  await fetch('/api/auth/csrf', { headers: { Accept: 'application/json' } })
  return readCookie(CSRF_COOKIE)
}

// Envoie une requête qui modifie quelque chose (POST, PUT, DELETE) et renvoie le JSON de la réponse,
// ou null si la réponse est vide (204).
// Le token CSRF est recopié dans l'en-tête X-XSRF-TOKEN : un autre site peut faire envoyer nos cookies
// par le navigateur, mais il ne peut ni lire ce cookie ni écrire cet en-tête, donc sa requête est refusée.
// body (facultatif) : objet envoyé en JSON.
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
