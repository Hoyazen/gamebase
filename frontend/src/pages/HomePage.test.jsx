import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { DISCORD_URL } from '../constants.js'
import { GAMES, jsonResponse } from '../testData.js'

// Teste l'accueil tel qu'il s'affiche dans le site : routes, SiteLayout et HomePage ensemble.
// fetch est simulé : il renvoie la liste des jeux, comme GET /api/games.
// Une nouvelle Response à chaque appel : la sidebar et le footer chargent tous les deux la liste.
function renderHomeAt(path) {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(jsonResponse(GAMES))))
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}

// La section qui contient le titre h2 donné
async function findSection(title) {
  const heading = await screen.findByRole('heading', { level: 2, name: title })
  return heading.closest('section')
}

afterEach(() => {
  vi.unstubAllGlobals()
  // Retire la fausse fonction scrollIntoView ajoutée par le test de l'ancre
  delete Element.prototype.scrollIntoView
})

describe('HomePage', () => {
  it('affiche le hero sur la bannière du premier jeu disponible', async () => {
    renderHomeAt('/')

    const title = await screen.findByRole('heading', { level: 1, name: /your game/i })
    const hero = title.closest('section')
    // Silver Palace est le premier jeu qui n'est pas "Coming soon"
    // Le fond est une vraie image (HeroBackground), décorative : alt="" la retire des rôles, on la retrouve par sa classe
    const background = hero.querySelector('.hero-background__image')
    expect(background).toHaveAttribute('src', GAMES[0].banner)
    // La version de 960 px pour les téléphones, l'original de 1920 px pour les grands écrans
    expect(background).toHaveAttribute('srcset',
      '/images/silver-palace/background/silver-palace.960w.webp 960w, /images/silver-palace/background/silver-palace.webp 1920w')
    expect(background).toHaveAttribute('sizes', '100vw')
    // L'image du LCP est téléchargée avant les autres
    expect(background).toHaveAttribute('fetchpriority', 'high')
    expect(background).toHaveAttribute('alt', '')
    expect(within(hero).getByText('The multi-game database')).toBeInTheDocument()
  })

  it('affiche une carte "Live" avec un lien et une carte "Coming soon" sans lien', async () => {
    renderHomeAt('/')
    const section = await findSection('Games')

    // La section est la cible des liens "All games"
    expect(section).toHaveAttribute('id', 'games')
    // Deux liens : "All games" du titre, et la carte de Silver Palace
    const links = within(section).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/#games', '/silver-palace'])

    const live = links[1]
    expect(within(live).getByText('Live')).toBeInTheDocument()
    expect(within(live).getByRole('img', { name: 'Silver Palace' })).toBeInTheDocument()
    expect(within(live).getByText(GAMES[0].tagline)).toBeInTheDocument()
    expect(within(live).getByText('Open database')).toBeInTheDocument()

    // Genshin Impact : pas de lien, le texte fixe des jeux à venir
    expect(within(section).getByText('Coming soon')).toBeInTheDocument()
    expect(within(section).getByRole('img', { name: 'Genshin Impact' }).closest('a')).toBeNull()
    expect(within(section).getByText('Database in preparation')).toBeInTheDocument()

    // Fond des cartes : l'original pour l'ordinateur, la version 960 px pour le mobile
    const backgrounds = section.querySelectorAll('.game-card__bg')
    expect(backgrounds[0].style.getPropertyValue('--card-image'))
      .toBe('url("/images/silver-palace/background/silver-palace.webp")')
    expect(backgrounds[0].style.getPropertyValue('--card-image-small'))
      .toBe('url("/images/silver-palace/background/silver-palace.960w.webp")')
    expect(backgrounds[1].style.getPropertyValue('--card-image-small'))
      .toBe('url("/images/genshin-impact/background/genshin-impact.960w.webp")')
  })

  it('affiche les 4 cases de "What you\'ll find"', async () => {
    renderHomeAt('/')
    const section = await findSection("What you'll find")

    const titles = within(section).getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)
    expect(titles).toEqual(['Characters & stats', 'Tier lists', 'Guides & builds', 'Many games, one place'])
  })

  it('mène au login (compte) et au Discord dans un nouvel onglet', async () => {
    renderHomeAt('/')
    const section = await findSection('Join Gamebase')

    // Create account ouvre directement l'onglet Sign up de la page de connexion
    expect(within(section).getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/login?tab=signup')
    expect(within(section).getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
    expect(within(section).getAllByRole('listitem')).toHaveLength(3)

    const discord = within(section).getByRole('link', { name: /join the server/i })
    expect(discord).toHaveAttribute('href', DISCORD_URL)
    expect(discord).toHaveAttribute('target', '_blank')
    // noopener : la page Discord ne peut pas prendre le contrôle de l'onglet de Gamebase
    expect(discord).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('descend jusqu\'à la section Games quand l\'adresse est /#games', async () => {
    // jsdom ne fait pas défiler la page : scrollIntoView n'existe pas, on le remplace par une espionne
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView

    renderHomeAt('/#games')
    const section = await findSection('Games')

    // waitFor et pas un expect direct : la section apparaît dans la page (commit de React)
    // un peu AVANT que l'effet de useScrollToHash ne s'exécute. Quand la machine est chargée,
    // React fait une pause entre les deux, et findSection peut se terminer dans cette pause.
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1))
    // this : l'élément sur lequel scrollIntoView a été appelé
    expect(scrollIntoView.mock.contexts[0]).toBe(section)
  })
})
