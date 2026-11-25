import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import EntryTile from './EntryTile.jsx'

function renderTile(props) {
  const { container } = render(
    <MemoryRouter>
      <EntryTile name="City Grime Alliance" image="/images/silver-palace/artefacts/city-grime-alliance.webp" {...props} />
    </MemoryRouter>,
  )
  return container
}

describe('EntryTile', () => {
  it('affiche un lien avec le nom, la description et le survol', () => {
    renderTile({ to: '/silver-palace/artefacts/city-grime-alliance', summary: '+8% DMG.' })

    const tile = screen.getByRole('link')
    expect(tile).toHaveAttribute('href', '/silver-palace/artefacts/city-grime-alliance')
    expect(tile).toHaveClass('card')
    expect(screen.getByText('+8% DMG.')).toBeInTheDocument()
  })

  it("n'affiche pas la ligne de description quand il n'y en a pas", () => {
    const container = renderTile({ to: '/x' })

    expect(container.querySelector('.entry-tile__summary')).toBeNull()
  })

  it("sans lien, affiche un simple bloc, sans survol", () => {
    const container = renderTile({})

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(container.querySelector('.entry-tile')).not.toHaveClass('card')
    expect(screen.getByText('City Grime Alliance')).toBeInTheDocument()
  })
})
