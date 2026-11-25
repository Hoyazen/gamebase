import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { GAMES, jsonResponse, pageCalls, SILVER_PALACE } from '../testData.js'

// Teste la page Guides dans le site : routes, GameLayout et GuidesPage ensemble.
// fetch est simulé : il renvoie le jeu, comme GET /api/games/silver-palace.
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('GuidesPage', () => {
  it('affiche le cadre "coming soon" sans appeler la route des catégories', async () => {
    // La réponse dépend de l'adresse : le footer appelle aussi GET /api/games
    const fetchMock = vi.fn((url) => Promise.resolve(jsonResponse(url === '/api/games' ? GAMES : SILVER_PALACE)))
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/silver-palace/guides']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { level: 1, name: 'Guides' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Guides coming soon' })).toBeInTheDocument()
    // Seul le jeu est chargé (en dehors du footer) : "guides" n'est pas traité comme une catégorie
    expect(pageCalls(fetchMock)).toEqual(['/api/games/silver-palace'])
  })
})
