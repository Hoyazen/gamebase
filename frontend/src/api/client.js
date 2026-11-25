// Seul endroit du front qui appelle fetch : toutes les fonctions de api/ passent par getJson.
//
// En développement, "/api/..." est transmis au back (localhost:8080) par le proxy de Vite
// (voir vite.config.js) : le navigateur ne parle qu'à un seul serveur, donc pas de CORS.

// Erreur renvoyée quand l'API répond avec un code d'erreur (404, 400, 500...).
// status permet aux pages de réagir selon le cas (afficher la page 404, un message...).
export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// Appelle GET /api<path> et renvoie le JSON de la réponse.
// signal (facultatif) : permet d'annuler la requête si la page change avant la réponse.
export async function getJson(path, { signal } = {}) {
  const response = await fetch(`/api${path}`, {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    // Le back renvoie ses erreurs au format ProblemDetail : { status, title, detail }
    let message = `Request failed with status ${response.status}`
    try {
      const problem = await response.json()
      if (problem.detail) message = problem.detail
    } catch {
      // Corps vide ou pas en JSON (par exemple si le back est arrêté) : on garde le message par défaut
    }
    throw new ApiError(response.status, message)
  }

  return response.json()
}
