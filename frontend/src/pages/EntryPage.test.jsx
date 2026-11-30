import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import {
  ARTEFACTS, BLOODBATH, BLOODLINE_FEUD, CINDERELLA, CITY_GRIME, EPIPHANIES, jsonResponse, pageCalls, SILVER_PALACE, WEAPONS,
} from '../testData.js'

// Simule l'API : chaque adresse connue renvoie sa donnée, les autres une erreur 404.
// Les réponses peuvent être changées par test (sans avertissement, avec un lore...).
function renderAt(path, api = {}) {
  const responses = {
    '/api/games/silver-palace': SILVER_PALACE,
    '/api/games/silver-palace/weapons/bloodbath': BLOODBATH,
    '/api/games/silver-palace/weapons': WEAPONS,
    '/api/games/silver-palace/epiphanies/bloodline-feud': BLOODLINE_FEUD,
    '/api/games/silver-palace/epiphanies': EPIPHANIES,
    '/api/games/silver-palace/artefacts/city-grime-alliance': CITY_GRIME,
    '/api/games/silver-palace/artefacts': ARTEFACTS,
    '/api/games/silver-palace/characters/cinderella': CINDERELLA,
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

  it("affiche « Last updated » seulement si la fiche a été modifiée par l'admin", async () => {
    renderAt('/silver-palace/weapons/bloodbath', {
      '/api/games/silver-palace/weapons/bloodbath': { ...BLOODBATH, updatedAt: '2026-11-28T18:30:00Z' },
    })

    expect(await screen.findByText('Last updated')).toBeInTheDocument()
    expect(screen.getByText('Nov 28, 2026')).toHaveAttribute('dateTime', '2026-11-28T18:30:00Z')
    expect(screen.getByText('Weapon')).toBeInTheDocument()
  })

  it("cache « Last updated » quand updatedAt vaut null (jamais modifiée)", async () => {
    renderAt('/silver-palace/weapons/bloodbath', {
      '/api/games/silver-palace/weapons/bloodbath': { ...BLOODBATH, updatedAt: null },
    })

    await screen.findByRole('heading', { level: 1, name: 'The Bloodbath Mystery' })
    expect(screen.getByText('Weapon')).toBeInTheDocument()
    expect(screen.queryByText('Last updated')).not.toBeInTheDocument()
  })

  it('affiche aussi « Last updated » sur les autres modèles de fiche', async () => {
    renderAt('/silver-palace/characters/cinderella', {
      '/api/games/silver-palace/characters/cinderella': { ...CINDERELLA, updatedAt: '2026-11-27T08:00:00Z' },
    })

    expect(await screen.findByText('Last updated')).toBeInTheDocument()
    expect(screen.getByText('Nov 27, 2026')).toBeInTheDocument()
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

  it("garde le nom de la fiche et affiche un message quand le modèle plante (error boundary)", async () => {
    // console.error : React et EntryErrorBoundary écrivent l'erreur dans la console, attendue ici.
    // mockImplementation la cache pour garder la sortie des tests lisible.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    // data valide pour le serveur, mais stats est un texte au lieu d'une liste : il a une longueur
    // (la section s'affiche) mais pas de .map, donc StatGrid plante
    renderAt('/silver-palace/weapons/bloodbath', {
      '/api/games/silver-palace/weapons/bloodbath': { ...BLOODBATH, data: { ...BLOODBATH.data, stats: 'ATK 48' } },
    })

    expect(await screen.findByRole('alert')).toHaveTextContent('This entry could not be displayed.')
    // Pas de page blanche : le nom, le lien de retour et la mise en page du jeu restent
    expect(screen.getByRole('heading', { level: 1, name: 'The Bloodbath Mystery' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'All weapons' })).toHaveAttribute('href', '/silver-palace/weapons')
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalled()
    consoleError.mockRestore()
  })

  it('affiche la page 404 quand la fiche est inconnue', async () => {
    renderAt('/silver-palace/weapons/unknown')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it("affiche la page 404 sans appeler l'API pour une catégorie dont la fiche n'est pas encore codée", async () => {
    const fetchMock = renderAt('/silver-palace/catalysts/alkali')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    // Un seul appel en dehors du footer : celui du jeu (fait par GameLayout)
    expect(pageCalls(fetchMock)).toEqual(['/api/games/silver-palace'])
  })
})

describe('EntryPage (epiphany)', () => {
  it("affiche l'en-tête : nom, rareté, niveau, type et lien de retour", async () => {
    renderAt('/silver-palace/epiphanies/bloodline-feud')

    expect(await screen.findByRole('heading', { level: 1, name: 'Bloodline Feud' })).toBeInTheDocument()
    expect(screen.getByText('5★')).toBeInTheDocument()
    expect(screen.getByText('Lv. 70')).toBeInTheDocument()
    expect(screen.getByText('Epiphany')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'All epiphanies' })).toHaveAttribute('href', '/silver-palace/epiphanies')
  })

  it("affiche les 4 stats au niveau donné et l'effet, sans slider", async () => {
    renderAt('/silver-palace/epiphanies/bloodline-feud')

    const stats = await screen.findByRole('region', { name: 'Stats' })
    expect(within(stats).getByText('Epiphany stats at level 70')).toBeInTheDocument()
    expect(within(stats).getAllByRole('definition').map((value) => value.textContent))
      .toEqual(['19.50%', '18%', '22.50%', '56.25%'])

    const effect = screen.getByRole('region', { name: 'Effect' })
    expect(within(effect).getByText('Bloodline Feud')).toBeInTheDocument()
    expect(within(effect).getByText('The holder gains +15% Amplitude Coefficient.')).toBeInTheDocument()
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
  })

  it('affiche les autres epiphanies de la même rareté, sans celle affichée', async () => {
    renderAt('/silver-palace/epiphanies/bloodline-feud', {
      '/api/games/silver-palace/epiphanies': [
        ...EPIPHANIES,
        { slug: 'minor-tale', name: 'Minor Tale', shortName: null, rarity: 4, image: null, attributes: {} },
      ],
    })

    const section = await screen.findByRole('region', { name: 'Related epiphanies' })
    expect(within(section).getByText('Other 5★ epiphanies')).toBeInTheDocument()
    // Bloodline Feud (affichée) et Minor Tale (4★) sont exclues
    expect(within(section).getAllByRole('link').map((link) => link.textContent)).toEqual(['Cinderella'])
    expect(within(section).getByRole('link', { name: 'Cinderella' }))
      .toHaveAttribute('href', '/silver-palace/epiphanies/cinderella')
  })

  it("cache le sous-titre du niveau et le badge quand le niveau n'est pas connu", async () => {
    renderAt('/silver-palace/epiphanies/bloodline-feud', {
      '/api/games/silver-palace/epiphanies/bloodline-feud': {
        ...BLOODLINE_FEUD, data: { ...BLOODLINE_FEUD.data, level: undefined },
      },
    })

    const stats = await screen.findByRole('region', { name: 'Stats' })
    expect(within(stats).queryByText(/at level/)).not.toBeInTheDocument()
    expect(screen.queryByText(/^Lv\./)).not.toBeInTheDocument()
  })
})

describe('EntryPage (artefact)', () => {
  it("affiche l'en-tête : nom, badges, type, sans rareté", async () => {
    renderAt('/silver-palace/artefacts/city-grime-alliance')

    expect(await screen.findByRole('heading', { level: 1, name: 'City Grime Alliance' })).toBeInTheDocument()
    expect(screen.getByText('Artefact set')).toBeInTheDocument()
    expect(screen.getByText('4 pieces')).toBeInTheDocument()
    expect(screen.getByText('Artefact')).toBeInTheDocument()
    expect(screen.queryByText(/★/)).not.toBeInTheDocument()
  })

  it("affiche l'effet du set", async () => {
    renderAt('/silver-palace/artefacts/city-grime-alliance')

    const effect = await screen.findByRole('region', { name: 'Set effect' })
    expect(within(effect).getByText('City Grime Alliance')).toBeInTheDocument()
    expect(within(effect).getByText(/deals \+8% DMG\./)).toBeInTheDocument()
  })

  it('affiche les stats des pièces au niveau maximum, puis au niveau choisi avec le slider', async () => {
    renderAt('/silver-palace/artefacts/city-grime-alliance')
    const slider = await screen.findByRole('slider', { name: 'Piece level' })
    const pieces = screen.getByRole('region', { name: 'Pieces' })
    const head = () => within(pieces).getByRole('heading', { name: 'Head' }).parentElement

    // La page s'ouvre sur le dernier niveau (80)
    expect(slider).toHaveAttribute('aria-valuetext', '80')
    expect(within(head()).getAllByRole('definition').map((value) => value.textContent)).toEqual(['132', '12%'])

    fireEvent.change(slider, { target: { value: '0' } })

    // Niveau 20 : valeurs arrondies (34.83 -> 35, 2.53%)
    expect(slider).toHaveAttribute('aria-valuetext', '20')
    expect(within(head()).getAllByRole('definition').map((value) => value.textContent)).toEqual(['35', '2.53%'])
    expect(within(pieces).getByRole('heading', { name: 'Neck' })).toBeInTheDocument()
  })

  it('affiche tous les autres sets, sans celui affiché', async () => {
    renderAt('/silver-palace/artefacts/city-grime-alliance')

    const section = await screen.findByRole('region', { name: 'Related artefacts' })
    expect(within(section).getByText('Other artefact sets')).toBeInTheDocument()
    expect(within(section).getAllByRole('link').map((link) => link.textContent)).toEqual(['Elitism'])
  })

  it("affiche seulement l'en-tête pour un artefact sans détail MongoDB", async () => {
    renderAt('/silver-palace/artefacts/elitism', {
      '/api/games/silver-palace/artefacts/elitism': {
        game: 'silver-palace', category: 'artefacts', slug: 'elitism', name: 'Elitism',
        rarity: null, image: null, data: {},
      },
    })

    expect(await screen.findByRole('heading', { level: 1, name: 'Elitism' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Set effect' })).not.toBeInTheDocument()
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
    expect(screen.queryByText(/pieces/)).not.toBeInTheDocument()
  })
})

describe('EntryPage (personnage)', () => {
  it("affiche l'en-tête : nom, alias, rareté, élément, rôle, identité, type et lien de retour", async () => {
    renderAt('/silver-palace/characters/cinderella')

    expect(await screen.findByRole('heading', { level: 1, name: 'Cinderella' })).toBeInTheDocument()
    // L'alias est un texte à part : il ne fait pas partie du titre
    expect(screen.getByText('Ashley')).toBeInTheDocument()
    expect(screen.getByText('5★')).toBeInTheDocument()
    expect(screen.getByText('Ignis')).toBeInTheDocument()
    expect(screen.getByText('Striker DPS')).toBeInTheDocument()
    expect(screen.getByText('Outlaw')).toBeInTheDocument()
    expect(screen.getByText('Character')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'All characters' })).toHaveAttribute('href', '/silver-palace/characters')
  })

  it("utilise le dossier d'icônes des filtres de la catégorie pour les badges", async () => {
    renderAt('/silver-palace/characters/cinderella')

    await screen.findByRole('heading', { level: 1, name: 'Cinderella' })
    const icon = (label) => screen.getByText(label).querySelector('img')
    expect(icon('Ignis')).toHaveAttribute('src', '/images/silver-palace/elements/ignis.webp')
    expect(icon('Striker DPS')).toHaveAttribute('src', '/images/silver-palace/roles/striker-dps.webp')
    expect(icon('Outlaw')).toHaveAttribute('src', '/images/silver-palace/identities/outlaw.webp')
  })

  it("s'ouvre sur l'onglet Profile, puis change d'onglet au clic", async () => {
    renderAt('/silver-palace/characters/cinderella')

    await screen.findByRole('heading', { level: 1, name: 'Cinderella' })
    const tablist = screen.getByRole('tablist', { name: 'Character sections' })
    expect(within(tablist).getAllByRole('tab').map((tab) => tab.textContent))
      .toEqual(['Profile', 'Review', 'Build', 'Teams & Synergies'])
    expect(screen.getByRole('tab', { name: 'Profile' })).toHaveAttribute('aria-selected', 'true')
    // Le contenu affiché porte le nom de son onglet (aria-labelledby)
    expect(screen.getByRole('tabpanel', { name: 'Profile' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Build' }))

    expect(screen.getByRole('tab', { name: 'Build' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Profile' })).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tabpanel', { name: 'Build' })).toBeInTheDocument()
  })

  it("cache l'alias et l'image quand ils n'existent pas", async () => {
    renderAt('/silver-palace/characters/rex', {
      '/api/games/silver-palace/characters/rex': {
        game: 'silver-palace', category: 'characters', slug: 'rex', name: 'Rex',
        rarity: 5, image: null, data: {},
      },
    })

    expect(await screen.findByRole('heading', { level: 1, name: 'Rex' })).toBeInTheDocument()
    expect(screen.queryByText('Ashley')).not.toBeInTheDocument()
    expect(document.querySelector('.entry-hero__visual')).not.toBeInTheDocument()
    // Les onglets restent affichés
    expect(screen.getByRole('tablist')).toBeInTheDocument()
  })
})

describe('EntryPage (personnage, onglet Profile)', () => {
  it('affiche les stats au niveau maximum, puis au niveau choisi avec le slider', async () => {
    renderAt('/silver-palace/characters/cinderella')
    const slider = await screen.findByRole('slider', { name: 'Character level' })
    const section = screen.getByRole('region', { name: 'Level stats' })
    const values = () => within(section).getAllByRole('definition').map((value) => value.textContent)

    // La fiche s'ouvre sur le dernier niveau (80) ; séparateur des milliers comme dans la maquette
    expect(slider).toHaveAttribute('aria-valuetext', '80')
    expect(within(section).getByText('Base HP')).toBeInTheDocument()
    expect(values()).toEqual(['5,433', '699', '485'])

    fireEvent.change(slider, { target: { value: '0' } })

    expect(slider).toHaveAttribute('aria-valuetext', '1')
    expect(values()).toEqual(['739', '95', '22'])
  })

  it('affiche les compétences avec leur type, leurs multiplicateurs et le niveau dans le sous-titre', async () => {
    renderAt('/silver-palace/characters/cinderella')

    const section = await screen.findByRole('region', { name: 'Skills' })
    expect(within(section).getByText('Short summaries · multipliers at skill level 20')).toBeInTheDocument()
    expect(within(section).getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent))
      .toEqual(['Double-Quenched Blade', 'Thermal Rampage'])
    expect(within(section).getByText('Basic Attack')).toBeInTheDocument()
    expect(within(section).getByText('ATK')).toBeInTheDocument()
    expect(within(section).getByText('338.73%')).toBeInTheDocument()
    // Le passif n'a pas de multiplicateur : une seule liste dans la section
    expect(within(section).getAllByRole('list')).toHaveLength(1)
  })

  it('affiche les bonus, les psyches et l\'artwork', async () => {
    renderAt('/silver-palace/characters/cinderella')

    const bonuses = await screen.findByRole('region', { name: 'Bonuses' })
    expect(within(bonuses).getAllByRole('definition').map((value) => value.textContent)).toEqual(['37.50%', '20.00%'])

    const psyches = screen.getByRole('region', { name: 'Psyches' })
    expect(within(psyches).getByText('P1 to P2')).toBeInTheDocument()
    expect(within(psyches).getByText('P1')).toBeInTheDocument()
    expect(within(psyches).getByRole('heading', { name: 'The Stolen Silver Allegory' })).toBeInTheDocument()

    // L'original en src, et les versions réduites dans srcset : le navigateur choisit la taille
    const artwork = screen.getByRole('img', { name: 'Cinderella full splash art' })
    expect(artwork).toHaveAttribute('src', '/images/silver-palace/characters/cinderella_full.webp')
    expect(artwork).toHaveAttribute('srcset', [
      '/images/silver-palace/characters/cinderella_full.640w.webp 640w',
      '/images/silver-palace/characters/cinderella_full.1024w.webp 1024w',
      '/images/silver-palace/characters/cinderella_full.webp 2048w',
    ].join(', '))
    expect(artwork).toHaveAttribute('loading', 'lazy')
    expect(artwork).toHaveAttribute('width', '2048')
  })

  it("n'affiche que le sous-titre court sans niveau de compétence", async () => {
    renderAt('/silver-palace/characters/cinderella', {
      '/api/games/silver-palace/characters/cinderella': {
        ...CINDERELLA, data: { ...CINDERELLA.data, skillLevel: undefined },
      },
    })

    const section = await screen.findByRole('region', { name: 'Skills' })
    expect(within(section).getByText('Short summaries')).toBeInTheDocument()
  })

  it("cache le contenu du Profile quand on choisit un autre onglet", async () => {
    renderAt('/silver-palace/characters/cinderella')
    await screen.findByRole('region', { name: 'Level stats' })

    fireEvent.click(screen.getByRole('tab', { name: 'Review' }))
    expect(screen.queryByRole('region', { name: 'Level stats' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Skills' })).not.toBeInTheDocument()
  })

  it.each([
    ['Review', 'Review coming soon', /A full review of Cinderella/],
    ['Build', 'Build coming soon', /Recommended weapon, epiphany and artefacts/],
    ['Teams & Synergies', 'Teams & synergies coming soon', 'Best teammates and team compositions for Cinderella will be added here.'],
  ])("affiche « coming soon » dans l'onglet %s", async (tabName, title, text) => {
    renderAt('/silver-palace/characters/cinderella')
    await screen.findByRole('heading', { level: 1, name: 'Cinderella' })

    fireEvent.click(screen.getByRole('tab', { name: tabName }))

    const panel = screen.getByRole('tabpanel', { name: tabName })
    expect(within(panel).getByRole('heading', { level: 2, name: title })).toBeInTheDocument()
    expect(within(panel).getByText(text)).toBeInTheDocument()
  })

  it("n'affiche aucune section du Profile pour un personnage sans détail", async () => {
    renderAt('/silver-palace/characters/rex', {
      '/api/games/silver-palace/characters/rex': {
        game: 'silver-palace', category: 'characters', slug: 'rex', name: 'Rex',
        rarity: 5, image: null, data: {},
      },
    })

    await screen.findByRole('heading', { level: 1, name: 'Rex' })
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
    for (const name of ['Level stats', 'Skills', 'Bonuses', 'Psyches', 'Artwork']) {
      expect(screen.queryByRole('heading', { name })).not.toBeInTheDocument()
    }
  })
})
