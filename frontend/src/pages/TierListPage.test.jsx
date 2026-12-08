import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { jsonResponse, pageCalls, SILVER_PALACE, TIER_LIST } from '../testData.js'

// Une nouvelle Response à chaque appel
const API = {
  '/api/games/silver-palace': SILVER_PALACE,
  '/api/games/silver-palace/tier-list': TIER_LIST,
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

async function tierRow(name) {
  const heading = await screen.findByRole('heading', { level: 2, name })
  return heading.closest('section')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('TierListPage', () => {
  it("affiche l'en-tête de la tier list et sa date de mise à jour", async () => {
    const fetchMock = renderAt('/silver-palace/tier-list')

    expect(await screen.findByRole('heading', { level: 1, name: 'Tier list' })).toBeInTheDocument()
    expect(screen.getByText(TIER_LIST.intro)).toBeInTheDocument()
    // en UTC, comme le back
    expect(screen.getByText('Nov 25, 2026')).toBeInTheDocument()
    expect(screen.getByText('CBT2')).toBeInTheDocument()
    // "tier-list" n'est pas pris pour une catégorie
    expect(fetchMock).toHaveBeenCalledWith('/api/games/silver-palace/tier-list', expect.anything())
    expect(fetchMock).not.toHaveBeenCalledWith('/api/games/silver-palace/characters', expect.anything())
  })

  it("affiche une ligne par tier dans l'ordre de l'API, avec ses cartes dans l'ordre", async () => {
    renderAt('/silver-palace/tier-list')

    await tierRow('SSS tier')
    const rows = screen.getAllByRole('heading', { level: 2 })
      .map((heading) => heading.getAttribute('aria-label'))
      .filter(Boolean)
    expect(rows).toEqual(['SSS tier', 'A tier', 'C tier'])

    const tierA = await tierRow('A tier')
    expect(within(tierA).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['5★Rex', '4★Alf'])
    // tier vide : la ligne reste, sans carte
    expect(within(await tierRow('C tier')).queryAllByRole('listitem')).toHaveLength(0)
  })

  it("utilise l'image card du personnage, et l'image de la fiche s'il n'en a pas", async () => {
    renderAt('/silver-palace/tier-list')

    const tierA = await tierRow('A tier')
    const [rex, alf] = within(tierA).getAllByRole('listitem')
    // alt vide : pas de rôle "img", on passe par le DOM
    expect(alf.querySelector('img')).toHaveAttribute('src', '/images/silver-palace/characters/alf_card.320w.webp')
    expect(rex.querySelector('img')).toHaveAttribute('src', '/images/silver-palace/characters/rex.320w.webp')
  })

  it('relie chaque carte à la fiche de son personnage', async () => {
    renderAt('/silver-palace/tier-list')

    const tierSss = await tierRow('SSS tier')
    expect(within(tierSss).getByRole('link', { name: /Cinderella/ }))
      .toHaveAttribute('href', '/silver-palace/characters/cinderella')
  })

  it("n'ajoute pas de lien quand la catégorie n'a pas de pages détaillées", async () => {
    const game = {
      ...SILVER_PALACE,
      categories: SILVER_PALACE.categories.map((category) =>
        category.slug === 'characters' ? { ...category, hasDetails: false } : category),
    }
    renderAt('/silver-palace/tier-list', { '/api/games/silver-palace': game })

    const tierSss = await tierRow('SSS tier')
    expect(within(tierSss).queryByRole('link')).not.toBeInTheDocument()
    expect(within(tierSss).getByText('Cinderella')).toBeInTheDocument()
  })

  it('pâlit les cartes des autres raretés avec le filtre Highlight, sans les cacher', async () => {
    renderAt('/silver-palace/tier-list')

    const tierA = await tierRow('A tier')
    const highlight = screen.getByRole('group', { name: 'Highlight' })
    expect(within(highlight).getAllByRole('button').map((button) => button.textContent)).toEqual(['All', '5★', '4★'])

    fireEvent.click(within(highlight).getByRole('button', { name: '4★' }))

    expect(within(highlight).getByRole('button', { name: '4★' })).toHaveAttribute('aria-pressed', 'true')
    const rex = within(tierA).getByRole('link', { name: /Rex/ })
    const alf = within(tierA).getByRole('link', { name: /Alf/ })
    // pâli mais affiché
    expect(rex).toHaveClass('entry-card--dimmed')
    expect(alf).not.toHaveClass('entry-card--dimmed')

    fireEvent.click(within(highlight).getByRole('button', { name: 'All' }))
    expect(rex).not.toHaveClass('entry-card--dimmed')
  })

  it('cache le filtre Highlight quand toutes les fiches ont la même rareté', async () => {
    const onlyFiveStars = { ...TIER_LIST, tiers: [TIER_LIST.tiers[0]] }
    renderAt('/silver-palace/tier-list', { '/api/games/silver-palace/tier-list': onlyFiveStars })

    await tierRow('SSS tier')
    expect(screen.queryByRole('group', { name: 'Highlight' })).not.toBeInTheDocument()
  })

  it('cache le patch quand la tier list n\'en a pas', async () => {
    renderAt('/silver-palace/tier-list', { '/api/games/silver-palace/tier-list': { ...TIER_LIST, patch: null } })

    expect(await screen.findByText('Nov 25, 2026')).toBeInTheDocument()
    expect(screen.queryByText(/Patch/)).not.toBeInTheDocument()
  })

  it('explique chaque tier décrit dans « How we rank »', async () => {
    renderAt('/silver-palace/tier-list')

    const heading = await screen.findByRole('heading', { level: 2, name: 'How we rank' })
    const section = heading.closest('section')
    const labels = within(section).getAllByRole('heading', { level: 3 }).map((title) => title.textContent)
    expect(labels).toEqual(['SSS tier: Top of the meta', 'A tier: Strong', 'C tier: Situational'])
    expect(within(section).getByText('The very best.')).toBeInTheDocument()
  })

  it("affiche la 404 sans appeler l'API quand le jeu n'a pas de tier list", async () => {
    const fetchMock = renderAt('/silver-palace/tier-list', {
      '/api/games/silver-palace': { ...SILVER_PALACE, hasTierList: false },
    })

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    // en dehors du footer
    expect(pageCalls(fetchMock)).toEqual(['/api/games/silver-palace'])
  })

  it("affiche la 404 quand l'API ne trouve pas la tier list", async () => {
    const fetchMock = vi.fn((url) => Promise.resolve(url === '/api/games/silver-palace'
      ? jsonResponse(SILVER_PALACE)
      : jsonResponse({ status: 404, detail: "Game 'silver-palace' has no tier list" }, 404)))
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/silver-palace/tier-list']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it("affiche un message quand l'API est injoignable", async () => {
    const fetchMock = vi.fn((url) => Promise.resolve(url === '/api/games/silver-palace'
      ? jsonResponse(SILVER_PALACE)
      : new Response('', { status: 500 })))
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/silver-palace/tier-list']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Could not load the tier list. Please try again later.')).toBeInTheDocument()
  })

  it('marque le lien Tier list de la sidebar comme actif', async () => {
    renderAt('/silver-palace/tier-list')

    const nav = await screen.findByRole('navigation', { name: 'Silver Palace' })
    expect(within(nav).getByRole('link', { name: 'Tier list' })).toHaveAttribute('aria-current', 'page')
  })
})
