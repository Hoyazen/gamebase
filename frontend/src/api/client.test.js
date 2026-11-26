import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearCsrfCookie, emptyResponse, jsonResponse, problemResponse, setCsrfCookie } from '../testData.js'
import { ApiError, getJson, sendJson } from './client.js'

// vi.stubGlobal remplace le vrai fetch par une fausse fonction : aucun appel réseau pendant les tests
function mockFetch(response) {
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  // Remet le vrai fetch pour les tests suivants
  vi.unstubAllGlobals()
  clearCsrfCookie()
})

describe('sendJson', () => {
  it('envoie le JSON avec le token CSRF du cookie dans l\'en-tête X-XSRF-TOKEN', async () => {
    setCsrfCookie('abc123')
    const fetchMock = mockFetch(jsonResponse({ username: 'ashley' }))

    await expect(sendJson('POST', '/auth/login', { email: 'a@b.c' })).resolves.toEqual({ username: 'ashley' })
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      headers: { Accept: 'application/json', 'X-XSRF-TOKEN': 'abc123', 'Content-Type': 'application/json' },
      body: '{"email":"a@b.c"}',
    })
  })

  it("demande d'abord un token CSRF au back quand le cookie n'existe pas encore", async () => {
    // Le faux back pose le cookie quand on appelle /api/auth/csrf, comme le vrai
    const fetchMock = vi.fn((url) => {
      if (url === '/api/auth/csrf') {
        setCsrfCookie('fresh-token')
        return Promise.resolve(emptyResponse())
      }
      return Promise.resolve(emptyResponse())
    })
    vi.stubGlobal('fetch', fetchMock)

    // 204 : pas de corps, sendJson renvoie null
    await expect(sendJson('POST', '/auth/logout')).resolves.toBeNull()
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/csrf')
    expect(fetchMock.mock.calls[1][1].headers['X-XSRF-TOKEN']).toBe('fresh-token')
    // Sans corps, pas d'en-tête Content-Type
    expect(fetchMock.mock.calls[1][1].headers).not.toHaveProperty('Content-Type')
  })

  it('garde les erreurs par champ d\'une réponse 400', async () => {
    setCsrfCookie()
    mockFetch(problemResponse(400, 'Invalid request.', { password: 'must be at least 12 characters' }))

    const error = await sendJson('POST', '/auth/register', {}).catch((caught) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.errors).toEqual({ password: 'must be at least 12 characters' })
  })
})

describe('getJson', () => {
  it('ajoute le préfixe /api et renvoie le JSON de la réponse', async () => {
    const fetchMock = mockFetch(jsonResponse({ slug: 'silver-palace' }))

    await expect(getJson('/games/silver-palace')).resolves.toEqual({ slug: 'silver-palace' })
    expect(fetchMock).toHaveBeenCalledWith('/api/games/silver-palace', expect.objectContaining({
      headers: { Accept: 'application/json' },
    }))
  })

  it("lance une ApiError avec le code et le message du ProblemDetail quand l'API répond une erreur", async () => {
    mockFetch(jsonResponse({ status: 404, title: 'Not Found', detail: "Game 'unknown' not found" }, 404))

    const error = await getJson('/games/unknown').catch((caught) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(404)
    expect(error.message).toBe("Game 'unknown' not found")
  })

  it("garde un message par défaut quand le corps de l'erreur n'est pas du JSON", async () => {
    mockFetch(new Response('Bad gateway', { status: 502 }))

    await expect(getJson('/games')).rejects.toMatchObject({
      status: 502,
      message: 'Request failed with status 502',
    })
  })
})
