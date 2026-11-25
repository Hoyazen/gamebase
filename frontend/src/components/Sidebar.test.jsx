import { fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import Sidebar from './Sidebar.jsx'

// Affiche la sidebar avec un lien de test dans son contenu.
// MemoryRouter : les composants Link ont besoin d'un routeur, même dans un test.
function renderSidebar() {
  render(
    <MemoryRouter>
      <Sidebar>
        <Link to="/silver-palace/weapons">Weapons</Link>
      </Sidebar>
    </MemoryRouter>,
  )
  // "complementary" est le rôle d'accessibilité d'une balise <aside>
  return screen.getByRole('complementary')
}

describe('Sidebar', () => {
  it('est fermée au départ, avec un bouton "Open menu"', () => {
    const sidebar = renderSidebar()

    expect(sidebar).not.toHaveClass('sidebar--open')
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false')
  })

  it("s'ouvre puis se referme avec le burger", () => {
    const sidebar = renderSidebar()

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(sidebar).toHaveClass('sidebar--open')
    expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Close menu' }))
    expect(sidebar).not.toHaveClass('sidebar--open')
  })

  it('se referme quand on clique sur un lien du menu', () => {
    const sidebar = renderSidebar()
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))

    fireEvent.click(screen.getByRole('link', { name: 'Weapons' }))

    expect(sidebar).not.toHaveClass('sidebar--open')
  })

  it("affiche les icônes d'en-tête (Discord, compte, langue)", () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: 'Join our Discord' })).toHaveAttribute('href', 'https://discord.gg/7xkThN7jN')
    expect(screen.getByRole('link', { name: 'Account' })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('button', { name: 'Language: English' })).toBeInTheDocument()
  })
})
