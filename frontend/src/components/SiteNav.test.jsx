import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { GAMES } from '../testData.js'
import SiteNav from './SiteNav.jsx'

// initialEntries : l'adresse "affichée" pendant le test, pour savoir quel lien doit être actif
function renderNavAt(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <SiteNav games={GAMES} />
    </MemoryRouter>,
  )
}

describe('SiteNav', () => {
  it('affiche "Home" actif et "All games" avec le nombre de jeux, vers la section Games', () => {
    renderNavAt('/')
    const main = screen.getByRole('navigation', { name: 'Main' })

    expect(within(main).getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
    // Le nombre compte aussi les jeux à venir, sur deux chiffres
    const allGames = within(main).getByRole('link', { name: 'All games 02' })
    expect(allGames).toHaveAttribute('href', '/#games')
    // Lien vers une ancre : il ne doit pas être marqué actif en même temps que "Home"
    expect(allGames).not.toHaveAttribute('aria-current')
  })

  it("affiche un lien pour un jeu disponible, et seulement du texte pour un jeu à venir", () => {
    renderNavAt('/')
    const gamesNav = screen.getByRole('navigation', { name: 'Games' })

    // Un seul lien : Genshin Impact n'a pas encore de page
    const links = within(gamesNav).getAllByRole('link')
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveTextContent('Silver Palace')
    expect(links[0]).toHaveAttribute('href', '/silver-palace')

    expect(within(gamesNav).getByText('Genshin Impact')).toBeInTheDocument()
    expect(within(gamesNav).getByText('Soon')).toBeInTheDocument()
  })

  it('utilise la version de 128 px des bannières pour les vignettes des jeux', () => {
    renderNavAt('/')
    const gamesNav = screen.getByRole('navigation', { name: 'Games' })

    // Vignettes décoratives (aria-hidden) : on les retrouve par leur classe
    const thumbs = [...gamesNav.querySelectorAll('.site-nav__thumb')].map((thumb) => thumb.style.getPropertyValue('--thumb-image'))
    expect(thumbs).toEqual([
      'url("/images/silver-palace/background/silver-palace.128w.webp")',
      'url("/images/genshin-impact/background/genshin-impact.128w.webp")',
    ])
  })

  it('affiche "About" et "Contact" sans lien (pas encore de page)', () => {
    renderNavAt('/')

    expect(screen.getByText('About')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'About' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Contact' })).not.toBeInTheDocument()
  })
})
