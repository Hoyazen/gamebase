import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GAMES, jsonResponse } from '../testData.js'
import Footer from './Footer.jsx'
import GamesProvider from './GamesProvider.jsx'

// fetch est simulé : il renvoie la réponse choisie par le test, comme GET /api/games.
// GamesProvider charge la liste et la fournit au footer, comme dans le site.
function renderFooter(response) {
  const fetchMock = vi.fn(() => Promise.resolve(response))
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter>
      <GamesProvider>
        <Footer />
      </GamesProvider>
    </MemoryRouter>,
  )
  return fetchMock
}

// La colonne "Games" du footer (le bloc qui contient son titre)
function gamesColumn() {
  return screen.getByText('Games').parentElement
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Footer', () => {
  it("liste les jeux de l'API : un lien pour un jeu disponible, du texte pour un jeu à venir", async () => {
    const fetchMock = renderFooter(jsonResponse(GAMES))

    const link = await screen.findByRole('link', { name: 'Silver Palace' })
    expect(link).toHaveAttribute('href', '/silver-palace')
    expect(fetchMock).toHaveBeenCalledWith('/api/games', expect.anything())

    // Genshin Impact : "Soon" et pas de lien (sa page renvoie une 404)
    const column = gamesColumn()
    expect(within(column).getByText('Genshin Impact · Soon')).toBeInTheDocument()
    expect(within(column).getAllByRole('link')).toHaveLength(1)
  })

  it('mène aux pages légales (Terms, Privacy Policy, Legal notice)', async () => {
    renderFooter(jsonResponse(GAMES))

    await screen.findByRole('link', { name: 'Silver Palace' })
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy')
    expect(screen.getByRole('link', { name: 'Legal notice' })).toHaveAttribute('href', '/legal')
  })

  it("garde le reste du footer si l'API ne répond pas", async () => {
    const fetchMock = renderFooter(jsonResponse({ detail: 'Server error' }, 500))

    // On attend la fin de la requête, puis on vérifie que la colonne est restée vide
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(within(gamesColumn()).queryAllByRole('link')).toHaveLength(0)
    expect(screen.getByRole('link', { name: 'Discord' })).toBeInTheDocument()
    expect(screen.getByText('© 2026 Gamebase — gamebase.me')).toBeInTheDocument()
  })
})
