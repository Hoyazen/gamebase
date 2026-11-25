import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import EntryCard from './EntryCard.jsx'

function renderCard(props) {
  const { container } = render(
    <MemoryRouter>
      <EntryCard to="/silver-palace/weapons/bloodbath" name="Bloodbath" {...props} />
    </MemoryRouter>,
  )
  return container
}

describe('EntryCard', () => {
  it('affiche le nom, le badge de rareté et la couleur de la rareté', () => {
    const container = renderCard({ image: '/images/silver-palace/weapons/bloodbath.webp', rarity: 5 })

    const card = screen.getByRole('link')
    expect(card).toHaveAttribute('href', '/silver-palace/weapons/bloodbath')
    expect(card).toHaveClass('entry-card--rarity-5')
    expect(screen.getByText('5★')).toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute('src', '/images/silver-palace/weapons/bloodbath.webp')
  })

  it("n'affiche ni badge ni barre sans rareté", () => {
    const container = renderCard({ image: '/x.webp', rarity: null })

    expect(screen.queryByText(/★/)).not.toBeInTheDocument()
    expect(container.querySelector('.entry-card__bar')).toBeNull()
  })

  it("affiche l'image par défaut quand la fiche n'a pas d'image", () => {
    const container = renderCard({ image: null, rarity: 3 })

    expect(container.querySelector('img')).toHaveAttribute('src', '/images/gamebase/logo.webp')
  })

  it("affiche l'image par défaut quand le fichier image est introuvable", () => {
    const container = renderCard({ image: '/images/missing.webp', rarity: 4 })

    // Simule l'erreur que le navigateur déclenche quand le fichier renvoie 404
    fireEvent.error(container.querySelector('img'))

    expect(container.querySelector('img')).toHaveAttribute('src', '/images/gamebase/logo.webp')
  })
})
