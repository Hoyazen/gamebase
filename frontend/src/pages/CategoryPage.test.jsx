import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { ARTEFACTS, CATALYSTS, EPIPHANIES, jsonResponse, SILVER_PALACE, WEAPONS } from '../testData.js'

// Réponses simulées de l'API, selon l'adresse appelée.
// Une Response ne peut être lue qu'une fois : on en crée une nouvelle à chaque appel.
const API = {
  '/api/games/silver-palace': SILVER_PALACE,
  '/api/games/silver-palace/weapons': WEAPONS,
  '/api/games/silver-palace/artefacts': ARTEFACTS,
  '/api/games/silver-palace/epiphanies': EPIPHANIES,
  '/api/games/silver-palace/catalysts': CATALYSTS,
}

function renderAt(path) {
  const fetchMock = vi.fn((url) => Promise.resolve(
    url in API ? jsonResponse(API[url]) : jsonResponse({ status: 404, detail: 'Not found' }, 404)))
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
  return fetchMock
}

// Le compteur "2 of 4 weapons" (le nombre est dans un <strong> à part).
// Testing Library retire les espaces au début du texte, d'où "of" sans espace devant.
function counter() {
  return screen.getByText(/^of \d+ /)
}

// Les cartes de la grille, par leur texte. waitFor réessaie jusqu'à ce que la grille soit affichée
// (les fiches arrivent après le premier affichage de la page).
async function cardNames() {
  const grid = await waitFor(() => {
    const element = document.querySelector('.entry-grid')
    if (!element) throw new Error('La grille des fiches n\'est pas encore affichée')
    return element
  })
  // Les enfants directs de la grille : les cartes, qu'elles soient des liens ou de simples blocs
  return [...grid.children].map((card) => card.textContent)
}

// La grille, une fois affichée (pour vérifier sa classe)
function grid() {
  return document.querySelector('.entry-grid')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('CategoryPage', () => {
  it("affiche l'en-tête de la catégorie et toutes ses fiches, avec le nom court", async () => {
    renderAt('/silver-palace/weapons')

    // Le point orange est décoratif (aria-hidden) : il ne fait pas partie du nom lu
    expect(await screen.findByRole('heading', { level: 1, name: 'Weapons' })).toBeInTheDocument()
    expect(screen.getByText(/Every Silver Palace weapon \(Mysteries\)/)).toBeInTheDocument()
    expect(await cardNames()).toEqual(['5★Bloodbath', '5★Chivalry', '4★Bitter Tea', '3★Bullet'])
    expect(counter().textContent).toBe('4 of 4 weapons')
    expect(screen.getByRole('link', { name: /Bloodbath/ })).toHaveAttribute('href', '/silver-palace/weapons/bloodbath')
  })

  it('propose les raretés présentes dans la liste, de la plus haute à la plus basse', async () => {
    renderAt('/silver-palace/weapons')

    const group = await screen.findByRole('group', { name: 'Rarity' })
    expect(within(group).getAllByRole('button').map((button) => button.textContent)).toEqual(['All', '5★', '4★', '3★'])
    expect(within(group).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('filtre par rareté', async () => {
    renderAt('/silver-palace/weapons')
    const group = await screen.findByRole('group', { name: 'Rarity' })

    fireEvent.click(within(group).getByRole('button', { name: '5★' }))

    expect(within(group).getByRole('button', { name: '5★' })).toHaveAttribute('aria-pressed', 'true')
    expect(await cardNames()).toEqual(['5★Bloodbath', '5★Chivalry'])
    expect(counter().textContent).toBe('2 of 4 weapons')
  })

  it('cherche par nom, sans tenir compte des majuscules, et efface la recherche avec la croix', async () => {
    renderAt('/silver-palace/weapons')
    const input = await screen.findByRole('searchbox', { name: 'Search a weapon' })

    fireEvent.change(input, { target: { value: '  BLOOD ' } })
    expect(await cardNames()).toEqual(['5★Bloodbath'])

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(input).toHaveValue('')
    expect(counter().textContent).toBe('4 of 4 weapons')
  })

  it('affiche "Reset filters" seulement quand un filtre est actif, et remet tout à zéro', async () => {
    renderAt('/silver-palace/weapons')
    const group = await screen.findByRole('group', { name: 'Rarity' })
    expect(screen.queryByRole('button', { name: 'Reset filters' })).not.toBeInTheDocument()

    fireEvent.click(within(group).getByRole('button', { name: '4★' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }))

    expect(within(group).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    expect(counter().textContent).toBe('4 of 4 weapons')
  })

  it('affiche un message quand aucune fiche ne correspond', async () => {
    renderAt('/silver-palace/weapons')
    const input = await screen.findByRole('searchbox', { name: 'Search a weapon' })

    fireEvent.change(input, { target: { value: 'nothing like this' } })

    expect(screen.getByText('No weapon found')).toBeInTheDocument()
    expect(counter().textContent).toBe('0 of 4 weapons')
    // Le bouton du message vide remet aussi tout à zéro (il y a deux boutons "Reset filters")
    fireEvent.click(screen.getAllByRole('button', { name: 'Reset filters' }).at(-1))
    expect(counter().textContent).toBe('4 of 4 weapons')
  })

  it("n'affiche pas de filtre de rareté quand les fiches n'en ont pas (catalysts)", async () => {
    renderAt('/silver-palace/catalysts')

    expect(await screen.findByRole('searchbox', { name: 'Search a catalyst' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Rarity' })).not.toBeInTheDocument()
    // Sans nom court, la carte affiche le nom complet
    expect(await cardNames()).toEqual(['Alkali', 'Tin'])
  })

  it('affiche des cartes horizontales avec la description quand elle existe (artefacts)', async () => {
    renderAt('/silver-palace/artefacts')

    // Le nom et la description sont dans la même carte ; Elitism n'a pas de description
    expect(await cardNames()).toEqual(['City Grime Alliance+8% DMG for every teammate.', 'Elitism'])
    expect(grid()).toHaveClass('entry-grid--tile')
    expect(document.querySelectorAll('.entry-tile')).toHaveLength(2)
    expect(document.querySelectorAll('.entry-tile__summary')).toHaveLength(1)
    // Les artefacts ont une page détaillée : les cartes sont des liens
    expect(screen.getByRole('link', { name: /City Grime Alliance/ }))
      .toHaveAttribute('href', '/silver-palace/artefacts/city-grime-alliance')
  })

  it("n'affiche pas de liens quand la catégorie n'a pas de page détaillée (catalysts)", async () => {
    renderAt('/silver-palace/catalysts')

    await cardNames()
    expect(grid()).toHaveClass('entry-grid--tile')
    expect(within(grid()).queryAllByRole('link')).toHaveLength(0)
    // Sans lien, pas de survol : la classe "card" n'est pas mise
    expect(document.querySelector('.entry-tile')).not.toHaveClass('card')
  })

  it("affiche des cartes à image entière, avec la rareté mais sans filtre de rareté (epiphanies)", async () => {
    renderAt('/silver-palace/epiphanies')

    expect(await cardNames()).toEqual(['5★Bloodline Feud', '5★Cinderella'])
    expect(grid()).toHaveClass('entry-grid--contain')
    expect(screen.getByRole('link', { name: /Bloodline Feud/ })).toHaveClass('entry-card--contain')
    // Une seule rareté dans la liste : le filtre ne servirait à rien
    expect(screen.queryByRole('group', { name: 'Rarity' })).not.toBeInTheDocument()
  })

  it('garde les cartes verticales classiques pour les armes', async () => {
    renderAt('/silver-palace/weapons')

    await cardNames()
    expect(grid()).toHaveClass('entry-grid--card')
    expect(document.querySelector('.entry-card--contain')).toBeNull()
  })

  it("affiche la page 404 pour une catégorie qui n'existe pas, sans appeler l'API des fiches", async () => {
    const fetchMock = renderAt('/silver-palace/unknown')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    // Un seul appel : celui du jeu (fait par GameLayout)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/api/games/silver-palace', expect.anything())
  })
})
