import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import Tabs from './Tabs.jsx'

const TABS = [
  { id: 'one', label: 'One' },
  { id: 'two', label: 'Two' },
  { id: 'three', label: 'Three' },
]

// Garde l'onglet choisi dans son état, comme le fait CharacterDetail
function TabsWithState() {
  const [selected, setSelected] = useState('one')
  return <Tabs label="Sections" tabs={TABS} selected={selected} onChange={setSelected} idPrefix="test" />
}

describe('Tabs', () => {
  it("ne laisse que l'onglet choisi dans l'ordre de la touche Tab", () => {
    render(<TabsWithState />)

    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveAttribute('tabindex', '-1')
  })

  it("choisit l'onglet suivant avec la flèche droite et y déplace le focus, puis revient au premier", () => {
    render(<TabsWithState />)
    const one = screen.getByRole('tab', { name: 'One' })
    const two = screen.getByRole('tab', { name: 'Two' })
    const three = screen.getByRole('tab', { name: 'Three' })

    fireEvent.keyDown(one, { key: 'ArrowRight' })
    expect(two).toHaveAttribute('aria-selected', 'true')
    expect(two).toHaveFocus()
    expect(one).toHaveAttribute('aria-selected', 'false')
    expect(two).toHaveAttribute('tabindex', '0')

    fireEvent.keyDown(two, { key: 'ArrowRight' })
    fireEvent.keyDown(three, { key: 'ArrowRight' })
    // Après le dernier, retour au premier
    expect(one).toHaveAttribute('aria-selected', 'true')
    expect(one).toHaveFocus()
  })

  it("passe au dernier onglet avec la flèche gauche depuis le premier", () => {
    render(<TabsWithState />)
    const one = screen.getByRole('tab', { name: 'One' })
    const three = screen.getByRole('tab', { name: 'Three' })

    fireEvent.keyDown(one, { key: 'ArrowLeft' })

    expect(three).toHaveAttribute('aria-selected', 'true')
    expect(three).toHaveFocus()
  })

  it('ne change pas d\'onglet avec une autre touche', () => {
    render(<TabsWithState />)
    const one = screen.getByRole('tab', { name: 'One' })

    fireEvent.keyDown(one, { key: 'ArrowDown' })

    expect(one).toHaveAttribute('aria-selected', 'true')
  })
})
