import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { GAMES, jsonResponse, pageCalls, SILVER_PALACE } from '../testData.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('GuidesPage', () => {
  it('affiche le cadre "coming soon" sans appeler la route des catégories', async () => {
    const fetchMock = vi.fn((url) => Promise.resolve(jsonResponse(url === '/api/games' ? GAMES : SILVER_PALACE)))
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/silver-palace/guides']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { level: 1, name: 'Guides' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Guides coming soon' })).toBeInTheDocument()
    // "guides" n'est pas pris pour une catégorie
    expect(pageCalls(fetchMock)).toEqual(['/api/games/silver-palace'])
  })
})
