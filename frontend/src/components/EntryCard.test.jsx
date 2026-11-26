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
    // Version réduite de 320 px, chargée seulement à l'approche de la zone visible
    expect(container.querySelector('img')).toHaveAttribute('src', '/images/silver-palace/weapons/bloodbath.320w.webp')
    expect(container.querySelector('img')).toHaveAttribute('loading', 'lazy')
  })

  it("n'affiche ni badge ni barre sans rareté", () => {
    const container = renderCard({ image: '/x.webp', rarity: null })

    expect(screen.queryByText(/★/)).not.toBeInTheDocument()
    expect(container.querySelector('.entry-card__bar')).toBeNull()
  })

  it('en version réduite, garde la barre de couleur mais pas le badge sur l\'image', () => {
    const container = renderCard({ image: '/x.webp', rarity: 4, compact: true })

    expect(screen.getByRole('link')).toHaveClass('entry-card--compact')
    expect(screen.queryByText('4★')).not.toBeInTheDocument()
    expect(container.querySelector('.entry-card__bar')).not.toBeNull()
  })

  it('en version image entière, ajoute la classe contain', () => {
    renderCard({ image: '/x.webp', rarity: 5, contain: true })

    expect(screen.getByRole('link')).toHaveClass('entry-card--contain')
  })

  it('en version portrait, ajoute la classe portrait', () => {
    renderCard({ image: '/x.webp', rarity: 5, portrait: true })

    expect(screen.getByRole('link')).toHaveClass('entry-card--portrait')
  })

  it('sans lien, affiche un simple bloc, sans survol', () => {
    const container = renderCard({ to: undefined, image: '/x.webp', rarity: 5 })

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(container.querySelector('.entry-card')).not.toHaveClass('card')
  })

  it("affiche l'image par défaut quand la fiche n'a pas d'image", () => {
    const container = renderCard({ image: null, rarity: 3 })

    expect(container.querySelector('img')).toHaveAttribute('src', '/images/gamebase/logo.128w.webp')
  })

  it("affiche l'image par défaut quand le fichier image est introuvable", () => {
    const container = renderCard({ image: '/images/missing.webp', rarity: 4 })

    // Simule l'erreur que le navigateur déclenche quand le fichier renvoie 404
    fireEvent.error(container.querySelector('img'))

    expect(container.querySelector('img')).toHaveAttribute('src', '/images/gamebase/logo.128w.webp')
  })
})
