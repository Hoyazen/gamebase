import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { DISCORD_URL } from '../constants.js'
import { GAMES, jsonResponse } from '../testData.js'

// Une nouvelle Response à chaque appel : sidebar et footer chargent tous les deux la liste.
function renderHomeAt(path) {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(jsonResponse(GAMES))))
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}

async function findSection(title) {
  const heading = await screen.findByRole('heading', { level: 2, name: title })
  return heading.closest('section')
}

afterEach(() => {
  vi.unstubAllGlobals()
  // ajoutée par le test de l'ancre
  delete Element.prototype.scrollIntoView
})

describe('HomePage', () => {
  it('affiche le hero sur la bannière du premier jeu disponible', async () => {
    renderHomeAt('/')

    const title = await screen.findByRole('heading', { level: 1, name: /your game/i })
    const hero = title.closest('section')
    // image décorative (alt="") : retrouvée par sa classe
    const background = hero.querySelector('.hero-background__image')
    expect(background).toHaveAttribute('src', GAMES[0].banner)
    expect(background).toHaveAttribute('srcset',
      '/images/silver-palace/background/silver-palace.960w.webp 960w, /images/silver-palace/background/silver-palace.webp 1920w')
    expect(background).toHaveAttribute('sizes', '100vw')
    // l'image du LCP passe avant les autres
    expect(background).toHaveAttribute('fetchpriority', 'high')
    expect(background).toHaveAttribute('alt', '')
    expect(within(hero).getByText('The multi-game database')).toBeInTheDocument()
  })

  it('affiche une carte "Live" avec un lien et une carte "Coming soon" sans lien', async () => {
    renderHomeAt('/')
    const section = await findSection('Games')

    expect(section).toHaveAttribute('id', 'games')
    // "All games" et la carte de Silver Palace
    const links = within(section).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/#games', '/silver-palace'])

    const live = links[1]
    expect(within(live).getByText('Live')).toBeInTheDocument()
    expect(within(live).getByRole('img', { name: 'Silver Palace' })).toBeInTheDocument()
    expect(within(live).getByText(GAMES[0].tagline)).toBeInTheDocument()
    expect(within(live).getByText('Open database')).toBeInTheDocument()

    expect(within(section).getByText('Coming soon')).toBeInTheDocument()
    expect(within(section).getByRole('img', { name: 'Genshin Impact' }).closest('a')).toBeNull()
    expect(within(section).getByText('Database in preparation')).toBeInTheDocument()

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

    expect(within(section).getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/login?tab=signup')
    expect(within(section).getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
    expect(within(section).getAllByRole('listitem')).toHaveLength(3)

    const discord = within(section).getByRole('link', { name: /join the server/i })
    expect(discord).toHaveAttribute('href', DISCORD_URL)
    expect(discord).toHaveAttribute('target', '_blank')
    expect(discord).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('descend jusqu\'à la section Games quand l\'adresse est /#games', async () => {
    // jsdom n'a pas scrollIntoView
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView

    renderHomeAt('/#games')
    const section = await findSection('Games')

    // waitFor : l'effet de useScrollToHash peut arriver un peu après la section sur une machine chargée
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1))
    // l'élément sur lequel scrollIntoView a été appelé
    expect(scrollIntoView.mock.contexts[0]).toBe(section)
  })
})
