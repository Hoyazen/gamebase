import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { UserContext } from '../api/userContext.js'
import {
  BLOODBATH, clearCsrfCookie, emptyResponse, jsonResponse, problemResponse, setCsrfCookie, SILVER_PALACE, TEST_USER,
  WEAPONS,
} from '../testData.js'
import FavoriteButton from './FavoriteButton.jsx'

const STATUS_URL = '/api/me/favorites/silver-palace/weapons/bloodbath'

// Affiche la page de connexion de test : l'adresse demandée après connexion (state.from)
function LoginProbe() {
  const location = useLocation()
  return <p>Login page, back to {location.state?.from}</p>
}

// Le bouton seul, avec un utilisateur choisi par le test et un faux back
function renderButton({ user = TEST_USER, routes = {} } = {}) {
  const fetchMock = vi.fn((url, options = {}) => {
    const key = `${options.method ?? 'GET'} ${url}`
    return Promise.resolve(routes[key] ? routes[key]() : problemResponse(404, 'Not found'))
  })
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter initialEntries={['/silver-palace/weapons/bloodbath']}>
      <UserContext value={{ user, loading: false }}>
        <Routes>
          <Route path="/silver-palace/weapons/bloodbath"
            element={<FavoriteButton game="silver-palace" category="weapons" slug="bloodbath" />} />
          <Route path="/login" element={<LoginProbe />} />
        </Routes>
      </UserContext>
    </MemoryRouter>,
  )
  return fetchMock
}

function favoriteButton() {
  return screen.getByRole('button', { name: 'Favorite' })
}

beforeEach(() => {
  setCsrfCookie()
})

afterEach(() => {
  vi.unstubAllGlobals()
  clearCsrfCookie()
})

describe('FavoriteButton', () => {
  it("envoie un visiteur vers la connexion, puis le ramènera sur la fiche, sans appeler l'API", () => {
    const fetchMock = renderButton({ user: null })

    expect(favoriteButton()).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(favoriteButton())

    expect(screen.getByText('Login page, back to /silver-palace/weapons/bloodbath')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("ajoute la fiche avec PUT et le token CSRF, puis passe à l'état enfoncé", async () => {
    const fetchMock = renderButton({
      routes: {
        [`GET ${STATUS_URL}`]: () => jsonResponse({ favorite: false }),
        [`PUT ${STATUS_URL}`]: () => emptyResponse(),
      },
    })
    // Activé quand l'état de départ est arrivé
    await waitFor(() => expect(favoriteButton()).toBeEnabled())
    expect(favoriteButton()).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(favoriteButton())

    await waitFor(() => expect(favoriteButton()).toHaveAttribute('aria-pressed', 'true'))
    const put = fetchMock.mock.calls.find(([, options]) => options?.method === 'PUT')
    expect(put[0]).toBe(STATUS_URL)
    expect(put[1].headers['X-XSRF-TOKEN']).toBe('test-csrf-token')
    // Le nom ne change pas avec l'état : seul aria-pressed change
    expect(favoriteButton()).toHaveAccessibleName('Favorite')
  })

  it('retire un favori avec DELETE', async () => {
    const fetchMock = renderButton({
      routes: {
        [`GET ${STATUS_URL}`]: () => jsonResponse({ favorite: true }),
        [`DELETE ${STATUS_URL}`]: () => emptyResponse(),
      },
    })
    await waitFor(() => expect(favoriteButton()).toHaveAttribute('aria-pressed', 'true'))

    fireEvent.click(favoriteButton())

    await waitFor(() => expect(favoriteButton()).toHaveAttribute('aria-pressed', 'false'))
    expect(fetchMock.mock.calls.some(([, options]) => options?.method === 'DELETE')).toBe(true)
  })

  it("garde l'ancien état et affiche une erreur si le back refuse", async () => {
    renderButton({
      routes: {
        [`GET ${STATUS_URL}`]: () => jsonResponse({ favorite: false }),
        [`PUT ${STATUS_URL}`]: () => problemResponse(500, 'Internal Server Error'),
      },
    })
    await waitFor(() => expect(favoriteButton()).toBeEnabled())

    fireEvent.click(favoriteButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not update favorites. Please try again.')
    expect(favoriteButton()).toHaveAttribute('aria-pressed', 'false')
  })

  it("est désactivé tant que l'état de départ n'est pas arrivé", () => {
    // La réponse n'arrive jamais : le bouton reste désactivé, on ne peut pas cliquer au hasard
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    render(
      <MemoryRouter>
        <UserContext value={{ user: TEST_USER, loading: false }}>
          <FavoriteButton game="silver-palace" category="weapons" slug="bloodbath" />
        </UserContext>
      </MemoryRouter>,
    )
    expect(favoriteButton()).toBeDisabled()
  })
})

describe('FavoriteButton dans une fiche', () => {
  it("s'affiche sous le titre de la fiche d'arme", async () => {
    const responses = {
      '/api/games/silver-palace': SILVER_PALACE,
      '/api/games/silver-palace/weapons/bloodbath': BLOODBATH,
      '/api/games/silver-palace/weapons': WEAPONS,
    }
    vi.stubGlobal('fetch', vi.fn((url) => Promise.resolve(
      url in responses ? jsonResponse(responses[url]) : problemResponse(404, 'Not found'))))
    render(
      <MemoryRouter initialEntries={['/silver-palace/weapons/bloodbath']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    const title = await screen.findByRole('heading', { level: 1, name: 'The Bloodbath Mystery' })
    // Le bouton vient juste après le bloc du titre, dans l'en-tête de la fiche
    expect(title.closest('.entry-hero__titles').nextElementSibling).toBe(favoriteButton())
  })
})
