import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import FilterGroup from './FilterGroup.jsx'

describe('FilterGroup', () => {
  it('affiche des boutons texte et indique le bouton sélectionné', () => {
    const onChange = vi.fn()
    render(
      <FilterGroup
        label="Rarity"
        options={[{ value: 'all', label: 'All' }, { value: '5', label: '5★' }]}
        value="all"
        onChange={onChange}
      />,
    )

    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: '5★' }))
    expect(onChange).toHaveBeenCalledWith('5')
  })

  it("affiche seulement l'icône d'une option qui en a une, avec son nom pour les lecteurs d'écran", () => {
    render(
      <FilterGroup
        label="Element"
        options={[{ value: 'ignis', label: 'Ignis', icon: '/images/silver-palace/elements/ignis.webp' }]}
        value={null}
        onChange={() => {}}
      />,
    )

    const button = screen.getByRole('button', { name: 'Ignis' })
    expect(button).toHaveClass('filter-chip--icon')
    expect(button).toHaveAttribute('title', 'Ignis')
    expect(button).toHaveAttribute('aria-pressed', 'false')
    // Le texte n'est pas affiché : seule l'image est dans le bouton
    expect(button.textContent).toBe('')
    expect(button.querySelector('img')).toHaveAttribute('src', '/images/silver-palace/elements/ignis.webp')
  })
})
