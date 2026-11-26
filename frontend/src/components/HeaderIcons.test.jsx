import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { UserContext } from '../api/userContext.js'
import { TEST_USER } from '../testData.js'
import HeaderIcons from './HeaderIcons.jsx'

// HeaderIcons seul, avec une valeur de contexte choisie par le test (sans appel à l'API)
function renderWith(user) {
  render(
    <MemoryRouter>
      <UserContext value={{ user, loading: false }}>
        <HeaderIcons />
      </UserContext>
    </MemoryRouter>,
  )
}

describe('HeaderIcons', () => {
  it('mène un visiteur vers la connexion', () => {
    renderWith(null)

    const link = screen.getByRole('link', { name: 'Account' })
    expect(link).toHaveAttribute('href', '/login')
    expect(link).not.toHaveClass('icon-btn--signed-in')
  })

  it("mène un utilisateur connecté vers son compte, en orange, avec son pseudo", () => {
    renderWith(TEST_USER)

    const link = screen.getByRole('link', { name: 'My account (ashley)' })
    expect(link).toHaveAttribute('href', '/account')
    expect(link).toHaveAttribute('title', 'ashley')
    // La classe qui met l'icône en orange (HeaderIcons.css)
    expect(link).toHaveClass('icon-btn--signed-in')
  })
})
