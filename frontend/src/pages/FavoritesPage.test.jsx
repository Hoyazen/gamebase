import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import UserProvider from '../components/UserProvider.jsx'
import { groupFavorites } from '../groupFavorites.js'
import { accountFetchMock, jsonResponse, problemResponse, TEST_USER } from '../testData.js'

// Même forme que GET /api/me/favorites, déjà triée par le back (jeu, catégorie, rareté, nom)
const FAVORITES = [
  {
    game: 'silver-palace', gameName: 'Silver Palace', category: 'characters', categoryName: 'Characters',
    hasDetails: true, slug: 'cinderella', name: 'Cinderella', shortName: null, rarity: 5,
    image: '/images/silver-palace/characters/cinderella.webp',
  },
  {
    game: 'silver-palace', gameName: 'Silver Palace', category: 'weapons', categoryName: 'Weapons',
    hasDetails: true, slug: 'bloodbath', name: 'The Bloodbath Mystery', shortName: 'Bloodbath', rarity: 5,
    image: '/images/silver-palace/weapons/bloodbath.webp',
  },
  {
    game: 'silver-palace', gameName: 'Silver Palace', category: 'catalysts', categoryName: 'Catalysts',
    hasDetails: false, slug: 'ember', name: 'Ember', shortName: null, rarity: null, image: null,
  },
]

function renderFavorites(response) {
  const fetchMock = accountFetchMock({
    me: TEST_USER,
    routes: { 'GET /api/me/favorites': () => response },
  })
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter initialEntries={['/account/favorites']}>
      <UserProvider>
        <AppRoutes />
      </UserProvider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('groupFavorites', () => {
  it('range par jeu puis par catégorie, en gardant l\'ordre du back', () => {
    const groups = groupFavorites(FAVORITES)
    expect(groups).toHaveLength(1)
    expect(groups[0].gameName).toBe('Silver Palace')
    expect(groups[0].categories.map((category) => category.category)).toEqual(['characters', 'weapons', 'catalysts'])
    expect(groups[0].categories[1].items[0].slug).toBe('bloodbath')
  })
})

describe('FavoritesPage', () => {
  it('affiche les favoris groupés par jeu et par catégorie, avec un lien vers chaque fiche', async () => {
    renderFavorites(jsonResponse(FAVORITES))

    expect(await screen.findByRole('heading', { level: 1, name: /My favorites/ })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Gamebase / My account / My favorites')

    const game = await screen.findByRole('region', { name: 'Silver Palace' })
    expect(within(game).getByRole('heading', { level: 2, name: 'Silver Palace' })).toBeInTheDocument()
    expect(within(game).getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent))
      .toEqual(['Characters', 'Weapons', 'Catalysts'])
    // Le nom court sur la carte, comme dans les listes
    expect(within(game).getByRole('link', { name: /Bloodbath/ }))
      .toHaveAttribute('href', '/silver-palace/weapons/bloodbath')
    expect(within(game).getByRole('link', { name: /Cinderella/ }))
      .toHaveAttribute('href', '/silver-palace/characters/cinderella')
  })

  it("n'affiche pas de lien pour une catégorie sans fiches détaillées (catalysts)", async () => {
    renderFavorites(jsonResponse(FAVORITES))

    expect(await screen.findByText('Ember')).toBeInTheDocument()
    expect(screen.getByText('Ember').closest('a')).toBeNull()
  })

  it('affiche un message et un lien vers les jeux quand il n\'y a aucun favori', async () => {
    renderFavorites(jsonResponse([]))

    expect(await screen.findByText('No favorites yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse games' })).toHaveAttribute('href', '/#games')
  })

  it('affiche un message si la liste ne se charge pas', async () => {
    renderFavorites(problemResponse(500, 'Internal Server Error'))

    expect(await screen.findByText('Could not load your favorites. Please try again later.')).toBeInTheDocument()
  })

  it('est accessible depuis la page du compte', async () => {
    const fetchMock = accountFetchMock({ me: TEST_USER })
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/account']}>
        <UserProvider>
          <AppRoutes />
        </UserProvider>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('link', { name: 'My favorites' })).toHaveAttribute('href', '/account/favorites')
  })
})
