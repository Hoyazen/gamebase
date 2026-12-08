import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { GAMES, jsonResponse, SILVER_PALACE } from '../testData.js'

// Une Response ne se lit qu'une fois : le footer a la sienne.
function renderAt(path, response) {
  const fetchMock = vi.fn((url) => Promise.resolve(url === '/api/games' ? jsonResponse(GAMES) : response))
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('GamePage', () => {
  it("charge le jeu depuis l'API et affiche l'en-tête", async () => {
    const fetchMock = renderAt('/silver-palace', jsonResponse(SILVER_PALACE))

    const title = await screen.findByRole('heading', { level: 1, name: 'Silver Palace' })
    expect(fetchMock).toHaveBeenCalledWith('/api/games/silver-palace', expect.anything())

    // "Characters" existe aussi dans la sidebar
    const hero = title.closest('section')
    expect(within(hero).getByText(SILVER_PALACE.description)).toBeInTheDocument()
    expect(within(hero).getByRole('link', { name: 'Characters' })).toHaveAttribute('href', '/silver-palace/characters')
    expect(within(hero).getByRole('link', { name: 'Tier list' })).toHaveAttribute('href', '/silver-palace/tier-list')
  })

  it('affiche une tuile par rubrique, dans l\'ordre de la maquette', async () => {
    renderAt('/silver-palace', jsonResponse(SILVER_PALACE))

    const heading = await screen.findByRole('heading', { level: 2, name: 'Database' })
    const section = heading.closest('section')
    const tiles = within(section).getAllByRole('link')

    expect(tiles.map((tile) => tile.getAttribute('href'))).toEqual([
      '/silver-palace/characters',
      '/silver-palace/tier-list',
      '/silver-palace/weapons',
      '/silver-palace/artefacts',
      '/silver-palace/epiphanies',
      '/silver-palace/catalysts',
      '/silver-palace/guides',
    ])
    expect(within(section).getByText('Profiles, skills & builds')).toBeInTheDocument()
    expect(within(section).getByText('Best characters ranked')).toBeInTheDocument()
  })

  it('affiche le dernier personnage avec sa rareté, son élément et son rôle', async () => {
    renderAt('/silver-palace', jsonResponse(SILVER_PALACE))

    const heading = await screen.findByRole('heading', { level: 2, name: 'Latest character' })
    const section = heading.closest('section')

    expect(within(section).getByText('5★')).toBeInTheDocument()
    expect(within(section).getByText('Ignis')).toBeInTheDocument()
    expect(within(section).getByText('Striker DPS')).toBeInTheDocument()
    // l'image full en priorité
    const image = within(section).getByRole('img', { name: 'Cinderella' })
    expect(image).toHaveAttribute('src', '/images/silver-palace/characters/cinderella_full.webp')
    // un téléphone ne télécharge pas l'original de 2048 px
    expect(image).toHaveAttribute('srcset',
      '/images/silver-palace/characters/cinderella_full.640w.webp 640w, '
      + '/images/silver-palace/characters/cinderella_full.1024w.webp 1024w, '
      + '/images/silver-palace/characters/cinderella_full.webp 2048w')
    expect(image).toHaveAttribute('sizes', '(max-width: 911px) 100vw, calc((50vw - 156px) * 1.9)')
    expect(within(section).getByRole('link', { name: /View character sheet/ }))
      .toHaveAttribute('href', '/silver-palace/characters/cinderella')
  })

  it("n'affiche ni bouton ni tuile Tier list quand le jeu n'a pas de tier list", async () => {
    renderAt('/silver-palace', jsonResponse({ ...SILVER_PALACE, hasTierList: false }))

    const title = await screen.findByRole('heading', { level: 1, name: 'Silver Palace' })
    expect(within(title.closest('section')).queryByRole('link', { name: 'Tier list' })).not.toBeInTheDocument()
    // aucun lien vers /tier-list sur toute la page
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href')))
      .not.toContain('/silver-palace/tier-list')
  })

  it("cache le bloc Latest character quand aucun personnage n'a de date de sortie", async () => {
    renderAt('/silver-palace', jsonResponse({ ...SILVER_PALACE, latestCharacter: null }))

    await screen.findByRole('heading', { level: 2, name: 'Database' })
    expect(screen.queryByRole('heading', { name: 'Latest character' })).not.toBeInTheDocument()
  })

  it("affiche la page 404 quand l'API ne trouve pas le jeu", async () => {
    renderAt('/unknown-game', jsonResponse({ status: 404, detail: "Game 'unknown-game' not found" }, 404))

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it("affiche un message quand l'API est injoignable", async () => {
    renderAt('/silver-palace', new Response('', { status: 500 }))

    expect(await screen.findByText('Could not load this page. Please try again later.')).toBeInTheDocument()
  })

  it("affiche la page 404 dans la mise en page du jeu pour une sous-page inconnue", async () => {
    renderAt('/silver-palace/unknown-page', jsonResponse(SILVER_PALACE))

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Silver Palace' })).toBeInTheDocument()
  })
})
