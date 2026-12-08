import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import {
  ARTEFACTS, CATALYSTS, CHARACTERS, EPIPHANIES, jsonResponse, pageCalls, SILVER_PALACE, WEAPONS,
} from '../testData.js'

// Une Response ne se lit qu'une fois : une nouvelle à chaque appel
const API = {
  '/api/games/silver-palace': SILVER_PALACE,
  '/api/games/silver-palace/characters': CHARACTERS,
  '/api/games/silver-palace/weapons': WEAPONS,
  '/api/games/silver-palace/artefacts': ARTEFACTS,
  '/api/games/silver-palace/epiphanies': EPIPHANIES,
  '/api/games/silver-palace/catalysts': CATALYSTS,
}

function renderAt(path, overrides = {}) {
  const api = { ...API, ...overrides }
  const fetchMock = vi.fn((url) => Promise.resolve(
    url in api ? jsonResponse(api[url]) : jsonResponse({ status: 404, detail: 'Not found' }, 404)))
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
  return fetchMock
}

// Testing Library retire les espaces de début, d'où "of" sans espace
function counter() {
  return screen.getByText(/^of \d+ /)
}

// waitFor : les fiches arrivent après le premier affichage
async function cardNames() {
  const grid = await waitFor(() => {
    const element = document.querySelector('.entry-grid')
    if (!element) throw new Error('La grille des fiches n\'est pas encore affichée')
    return element
  })
  return [...grid.children].map((card) => card.textContent)
}

function grid() {
  return document.querySelector('.entry-grid')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('CategoryPage', () => {
  it('réserve la place de la liste pendant son chargement (la page ne saute pas)', async () => {
    // la liste ne répond jamais
    const fetchMock = vi.fn((url) => url === '/api/games/silver-palace/weapons'
      ? new Promise(() => {})
      : Promise.resolve(jsonResponse(url === '/api/games/silver-palace' ? SILVER_PALACE : [])))
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/silver-palace/weapons']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    // sinon on trouverait le « Loading… » de GameLayout
    expect(await screen.findByRole('heading', { level: 1, name: 'Weapons' })).toBeInTheDocument()
    // jsdom ne calcule pas la mise en page : on vérifie la classe
    expect(within(screen.getByRole('region', { name: 'Weapons' })).getByText('Loading…')).toHaveClass('loading-space')
  })

  it("affiche l'en-tête de la catégorie et toutes ses fiches, avec le nom court", async () => {
    renderAt('/silver-palace/weapons')

    // le point orange est aria-hidden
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
    // il y a deux boutons "Reset filters"
    fireEvent.click(screen.getAllByRole('button', { name: 'Reset filters' }).at(-1))
    expect(counter().textContent).toBe('4 of 4 weapons')
  })

  it("n'affiche pas de filtre de rareté quand les fiches n'en ont pas (catalysts)", async () => {
    renderAt('/silver-palace/catalysts')

    expect(await screen.findByRole('searchbox', { name: 'Search a catalyst' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Rarity' })).not.toBeInTheDocument()
    expect(await cardNames()).toEqual(['Alkali', 'Tin'])
  })

  it('affiche des cartes horizontales avec la description quand elle existe (artefacts)', async () => {
    renderAt('/silver-palace/artefacts')

    // Elitism n'a pas de description
    expect(await cardNames()).toEqual(['City Grime Alliance+8% DMG for every teammate.', 'Elitism'])
    expect(grid()).toHaveClass('entry-grid--tile')
    expect(document.querySelectorAll('.entry-tile')).toHaveLength(2)
    expect(document.querySelectorAll('.entry-tile__summary')).toHaveLength(1)
    expect(screen.getByRole('link', { name: /City Grime Alliance/ }))
      .toHaveAttribute('href', '/silver-palace/artefacts/city-grime-alliance')
  })

  it("n'affiche pas de liens quand la catégorie n'a pas de page détaillée (catalysts)", async () => {
    renderAt('/silver-palace/catalysts')

    await cardNames()
    expect(grid()).toHaveClass('entry-grid--tile')
    expect(within(grid()).queryAllByRole('link')).toHaveLength(0)
    // sans lien, pas de survol
    expect(document.querySelector('.entry-tile')).not.toHaveClass('card')
  })

  it("affiche des cartes à image entière, avec la rareté mais sans filtre de rareté (epiphanies)", async () => {
    renderAt('/silver-palace/epiphanies')

    expect(await cardNames()).toEqual(['5★Bloodline Feud', '5★Cinderella'])
    expect(grid()).toHaveClass('entry-grid--contain')
    expect(screen.getByRole('link', { name: /Bloodline Feud/ })).toHaveClass('entry-card--contain')
    expect(screen.queryByRole('group', { name: 'Rarity' })).not.toBeInTheDocument()
  })

  it('garde les cartes verticales classiques pour les armes', async () => {
    renderAt('/silver-palace/weapons')

    await cardNames()
    expect(grid()).toHaveClass('entry-grid--card')
    expect(document.querySelector('.entry-card--contain')).toBeNull()
  })

  describe('personnages : filtres élément et rôle, cartes portrait', () => {
    async function buttonNames(groupName) {
      const group = await screen.findByRole('group', { name: groupName })
      return within(group).getAllByRole('button').map((button) => button.getAttribute('aria-label'))
    }

    async function clickFilter(groupName, buttonName) {
      const group = await screen.findByRole('group', { name: groupName })
      fireEvent.click(within(group).getByRole('button', { name: buttonName }))
    }

    it('affiche les filtres de la catégorie, avec les seules valeurs présentes, dans l\'ordre de labels.js', async () => {
      renderAt('/silver-palace/characters')

      // Rarity, puis l'ordre de l'API
      await screen.findByRole('group', { name: 'Element' })
      expect(screen.getAllByRole('group').map((group) => group.getAttribute('aria-label')))
        .toEqual(['Rarity', 'Element', 'Role'])
      // aucun personnage n'a Alba ni Glacies
      expect(await buttonNames('Element')).toEqual(['Fulmen', 'Ignis'])
      expect(await buttonNames('Role'))
        .toEqual(['Striker DPS', 'Resonance DPS', 'Break Suppressor', 'Combat Support'])
    })

    it('affiche une icône par bouton, avec son nom au survol', async () => {
      renderAt('/silver-palace/characters')
      const group = await screen.findByRole('group', { name: 'Element' })

      const ignis = within(group).getByRole('button', { name: 'Ignis' })
      expect(ignis).toHaveAttribute('title', 'Ignis')
      expect(ignis.querySelector('img')).toHaveAttribute('src', '/images/silver-palace/elements/ignis.webp')
      // pas de bouton "All" pour ces filtres
      expect(within(group).getAllByRole('button').filter((button) => button.getAttribute('aria-pressed') === 'true'))
        .toHaveLength(0)
    })

    it('filtre par élément, et désélectionne au deuxième clic', async () => {
      renderAt('/silver-palace/characters')

      await clickFilter('Element', 'Ignis')
      expect(await cardNames()).toEqual(['5★Cinderella', '5★Red Rose', '4★Alf'])
      expect(counter().textContent).toBe('3 of 5 characters')

      await clickFilter('Element', 'Ignis')
      expect(counter().textContent).toBe('5 of 5 characters')
      expect(screen.queryByRole('button', { name: 'Reset filters' })).not.toBeInTheDocument()
    })

    it('combine les filtres, et "Reset filters" les remet tous à zéro', async () => {
      renderAt('/silver-palace/characters')

      await clickFilter('Element', 'Ignis')
      await clickFilter('Role', 'Combat Support')
      expect(await cardNames()).toEqual(['5★Red Rose'])
      await clickFilter('Rarity', '4★')
      expect(screen.getByText('No character found')).toBeInTheDocument()

      fireEvent.click(screen.getAllByRole('button', { name: 'Reset filters' }).at(-1))
      expect(counter().textContent).toBe('5 of 5 characters')
      expect(screen.getByRole('button', { name: 'Ignis' })).toHaveAttribute('aria-pressed', 'false')
      expect(screen.getByRole('button', { name: 'Combat Support' })).toHaveAttribute('aria-pressed', 'false')
    })

    it("affiche l'image card en hauteur, ou l'image de la fiche quand il n'y en a pas", async () => {
      renderAt('/silver-palace/characters')

      await cardNames()
      expect(grid()).toHaveClass('entry-grid--portrait')
      const cinderella = screen.getByRole('link', { name: /Cinderella/ })
      expect(cinderella).toHaveClass('entry-card--portrait')
      expect(cinderella).toHaveAttribute('href', '/silver-palace/characters/cinderella')
      expect(cinderella.querySelector('img')).toHaveAttribute('src', '/images/silver-palace/characters/cinderella_card.320w.webp')
      // pas d'images.card : l'icône à la place
      expect(screen.getByRole('link', { name: /Rex/ }).querySelector('img'))
        .toHaveAttribute('src', '/images/silver-palace/characters/rex.320w.webp')
    })

    it("cache un groupe de filtres qui n'a qu'une seule valeur", async () => {
      const sameElement = CHARACTERS.map((entry) => ({ ...entry, attributes: { ...entry.attributes, element: 'ignis' } }))
      renderAt('/silver-palace/characters', { '/api/games/silver-palace/characters': sameElement })

      expect(await screen.findByRole('group', { name: 'Role' })).toBeInTheDocument()
      expect(screen.queryByRole('group', { name: 'Element' })).not.toBeInTheDocument()
    })
  })

  it("affiche la page 404 pour une catégorie qui n'existe pas, sans appeler l'API des fiches", async () => {
    const fetchMock = renderAt('/silver-palace/unknown')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    // en dehors du footer
    expect(pageCalls(fetchMock)).toEqual(['/api/games/silver-palace'])
  })
})
