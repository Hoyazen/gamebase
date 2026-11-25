import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '../testData.js'
import { ApiError, getJson } from './client.js'

// vi.stubGlobal remplace le vrai fetch par une fausse fonction : aucun appel réseau pendant les tests
function mockFetch(response) {
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  // Remet le vrai fetch pour les tests suivants
  vi.unstubAllGlobals()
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
