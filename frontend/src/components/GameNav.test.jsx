import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { SILVER_PALACE } from '../testData.js'
import GameNav from './GameNav.jsx'

// initialEntries : l'adresse "affichée" pendant le test, pour savoir quel lien doit être actif
function renderNavAt(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <GameNav game={SILVER_PALACE} />
    </MemoryRouter>,
  )
  return screen.getByRole('navigation', { name: 'Silver Palace' })
}

describe('GameNav', () => {
  it("affiche les liens dans l'ordre de la maquette", () => {
    const nav = renderNavAt('/silver-palace')

    const names = within(nav).getAllByRole('link').map((link) => link.textContent)
    expect(names).toEqual(['Home', 'Characters', 'Tier list', 'Weapons', 'Artefacts', 'Epiphanies', 'Catalysts', 'Guides'])
  })

  it('marque le lien de la page affichée comme actif (aria-current="page", en orange dans le CSS)', () => {
    const nav = renderNavAt('/silver-palace/weapons')

    expect(within(nav).getByRole('link', { name: 'Weapons' })).toHaveAttribute('aria-current', 'page')
    // "Home" n'est actif que sur /silver-palace exactement
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  it("reste actif sur la fiche d'un élément de la catégorie", () => {
    const nav = renderNavAt('/silver-palace/weapons/bloodbath')

    expect(within(nav).getByRole('link', { name: 'Weapons' })).toHaveAttribute('aria-current', 'page')
  })

  it('affiche la bannière avec le logo du jeu', () => {
    renderNavAt('/silver-palace')

    const banner = screen.getByRole('link', { name: 'Silver Palace home' })
    expect(banner).toHaveAttribute('href', '/silver-palace')
    expect(within(banner).getByRole('img', { name: 'Silver Palace' })).toHaveAttribute('src', SILVER_PALACE.logo)
    // Fond : l'original pour l'ordinateur, la version 960 px (celle du hero sur téléphone) pour le mobile
    expect(banner.style.getPropertyValue('--banner-image'))
      .toBe('url("/images/silver-palace/background/silver-palace.webp")')
    expect(banner.style.getPropertyValue('--banner-image-small'))
      .toBe('url("/images/silver-palace/background/silver-palace.960w.webp")')
  })
})
