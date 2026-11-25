import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { GAMES, jsonResponse, SILVER_PALACE } from '../testData.js'

// Les appels faits exactement à /api/games (sans compter /api/games/silver-palace)
function gamesListCalls(fetchMock) {
  return fetchMock.mock.calls.filter(([url]) => url === '/api/games')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('GamesProvider', () => {
  it("appelle /api/games une seule fois, même en passant de l'accueil à la page d'un jeu", async () => {
    // La fausse réponse est choisie selon l'adresse : la liste des jeux ou le détail de Silver Palace
    const fetchMock = vi.fn((url) => Promise.resolve(jsonResponse(url === '/api/games' ? GAMES : SILVER_PALACE)))
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    // Accueil : la sidebar des jeux et la colonne "Games" du footer utilisent la même réponse
    const siteNav = await screen.findByRole('navigation', { name: 'Games' })
    expect(screen.getByText('Genshin Impact · Soon')).toBeInTheDocument()
    expect(gamesListCalls(fetchMock)).toHaveLength(1)

    // On change de mise en page (SiteLayout → GameLayout) en cliquant sur le jeu dans la sidebar
    fireEvent.click(within(siteNav).getByRole('link', { name: /Silver Palace/ }))
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/games/silver-palace', expect.anything())

    // Le footer de la page du jeu a toujours la liste, sans nouvel appel à /api/games
    expect(screen.getByText('Genshin Impact · Soon')).toBeInTheDocument()
    expect(gamesListCalls(fetchMock)).toHaveLength(1)
  })
})
