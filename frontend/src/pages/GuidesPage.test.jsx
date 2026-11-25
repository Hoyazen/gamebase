import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { jsonResponse, SILVER_PALACE } from '../testData.js'

// Teste la page Guides dans le site : routes, GameLayout et GuidesPage ensemble.
// fetch est simulé : il renvoie le jeu, comme GET /api/games/silver-palace.
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('GuidesPage', () => {
  it('affiche le cadre "coming soon" sans appeler la route des catégories', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(SILVER_PALACE))
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/silver-palace/guides']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { level: 1, name: 'Guides' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Guides coming soon' })).toBeInTheDocument()
    // Seul le jeu est chargé : "guides" n'est pas traité comme une catégorie (pas de 404)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/api/games/silver-palace', expect.anything())
  })
})
