import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { BLOODBATH, jsonResponse, SILVER_PALACE, WEAPONS } from '../testData.js'

// Simule l'API : chaque adresse connue renvoie sa donnée, les autres une erreur 404.
// Les réponses peuvent être changées par test (sans avertissement, avec un lore...).
function renderAt(path, api = {}) {
  const responses = {
    '/api/games/silver-palace': SILVER_PALACE,
    '/api/games/silver-palace/weapons/bloodbath': BLOODBATH,
    '/api/games/silver-palace/weapons': WEAPONS,
    ...api,
  }
  const fetchMock = vi.fn((url) => Promise.resolve(
    url in responses ? jsonResponse(responses[url]) : jsonResponse({ status: 404, detail: 'Not found' }, 404)))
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

describe('EntryPage (arme)', () => {
  it("affiche l'en-tête de l'arme : nom, rareté, identité, type et lien de retour", async () => {
    renderAt('/silver-palace/weapons/bloodbath')

    expect(await screen.findByRole('heading', { level: 1, name: 'The Bloodbath Mystery' })).toBeInTheDocument()
    expect(screen.getByText('5★')).toBeInTheDocument()
    expect(screen.getByText('Saviour')).toBeInTheDocument()
    expect(screen.getByText('Weapon')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'All weapons' })).toHaveAttribute('href', '/silver-palace/weapons')
  })

  it("affiche l'avertissement du jeu et les stats", async () => {
    renderAt('/silver-palace/weapons/bloodbath')

    expect(await screen.findByRole('note')).toHaveTextContent('Data based on the closed beta test (CBT2).')
    const stats = screen.getByRole('region', { name: 'Stats' })
    expect(within(stats).getByText('ATK')).toBeInTheDocument()
    expect(within(stats).getByText('2,400')).toBeInTheDocument()
  })

  it('change le texte de l\'effet avec le slider des raffinements', async () => {
    renderAt('/silver-palace/weapons/bloodbath')
    const slider = await screen.findByRole('slider', { name: 'Refinement' })

    // La page s'ouvre sur R1
    expect(slider).toHaveAttribute('aria-valuetext', 'R1')
    expect(screen.getByText('The wielder gains 24% ATK.')).toBeInTheDocument()
    expect(screen.getByText('Refinement R1 to R3')).toBeInTheDocument()

    fireEvent.change(slider, { target: { value: '2' } })

    expect(slider).toHaveAttribute('aria-valuetext', 'R3')
    expect(screen.getByText('The wielder gains 32% ATK.')).toBeInTheDocument()
    expect(screen.queryByText('The wielder gains 24% ATK.')).not.toBeInTheDocument()
  })

  it("cache le lore et l'avertissement quand ils n'existent pas", async () => {
    renderAt('/silver-palace/weapons/bloodbath', {
      '/api/games/silver-palace': { ...SILVER_PALACE, notice: null },
    })
    await screen.findByRole('heading', { level: 1, name: 'The Bloodbath Mystery' })
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Lore' })).not.toBeInTheDocument()
  })

  it('affiche le lore quand il existe', async () => {
    renderAt('/silver-palace/weapons/bloodbath', {
      '/api/games/silver-palace/weapons/bloodbath': { ...BLOODBATH, data: { ...BLOODBATH.data, lore: { en: 'A red story.' } } },
    })

    expect(await screen.findByRole('heading', { name: 'Lore' })).toBeInTheDocument()
    expect(screen.getByText('A red story.')).toBeInTheDocument()
  })

  it("affiche seulement l'en-tête pour une arme sans détail MongoDB", async () => {
    renderAt('/silver-palace/weapons/chivalry', {
      '/api/games/silver-palace/weapons/chivalry': {
        game: 'silver-palace', category: 'weapons', slug: 'chivalry', name: 'The Chivalry Mystery',
        rarity: 5, image: null, data: {},
      },
    })

    expect(await screen.findByRole('heading', { level: 1, name: 'The Chivalry Mystery' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Stats' })).not.toBeInTheDocument()
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
  })

  it("affiche les autres armes de la même identité, groupées par rareté, sans l'arme affichée", async () => {
    renderAt('/silver-palace/weapons/bloodbath')

    const section = await screen.findByRole('region', { name: 'Related weapons' })
    expect(within(section).getByText('Other Saviour weapons')).toBeInTheDocument()
    // Bloodbath (l'arme affichée) et Chivalry (pas d'identité) sont exclues ; l'ordre de l'API est gardé
    expect(within(section).getAllByRole('link').map((link) => link.textContent)).toEqual(['Bitter Tea', 'Bullet'])
    expect(within(section).getByText('4★')).toBeInTheDocument()
    expect(within(section).getByText('3★')).toBeInTheDocument()
    expect(within(section).getByRole('link', { name: 'Bullet' })).toHaveAttribute('href', '/silver-palace/weapons/bullet')
  })

  it("n'affiche pas Related weapons quand aucune autre arme n'a la même identité", async () => {
    renderAt('/silver-palace/weapons/bloodbath', {
      '/api/games/silver-palace/weapons': WEAPONS.map((weapon) =>
        weapon.slug === 'bloodbath' ? weapon : { ...weapon, attributes: {} }),
    })

    // On attend que la liste des armes soit chargée (2e appel) avant de vérifier l'absence
    await screen.findByRole('heading', { level: 1, name: 'The Bloodbath Mystery' })
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/games/silver-palace/weapons', expect.anything()))
    // setTimeout 0 : laisse React lire la réponse et réafficher la page avant de vérifier
    // (sans cette attente, le test passerait même si la section apparaissait juste après)
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(screen.queryByRole('heading', { name: 'Related weapons' })).not.toBeInTheDocument()
  })

  it('affiche la page 404 quand la fiche est inconnue', async () => {
    renderAt('/silver-palace/weapons/unknown')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it("affiche la page 404 sans appeler l'API pour une catégorie dont la fiche n'est pas encore codée", async () => {
    const fetchMock = renderAt('/silver-palace/catalysts/alkali')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    // Un seul appel : celui du jeu (fait par GameLayout)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
