import { fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ScrollToTop from './ScrollToTop.jsx'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ScrollToTop', () => {
  it('remonte en haut de la page quand on change de page', () => {
    // jsdom ne fait pas défiler de vraie fenêtre : on remplace scrollTo par une fonction espionne
    const scrollTo = vi.fn()
    vi.stubGlobal('scrollTo', scrollTo)
    render(
      <MemoryRouter initialEntries={['/silver-palace/weapons/bloodbath']}>
        <ScrollToTop />
        <Link to="/silver-palace/weapons/bullet">Bullet</Link>
      </MemoryRouter>,
    )
    scrollTo.mockClear()

    fireEvent.click(screen.getByRole('link', { name: 'Bullet' }))

    expect(scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it("ne remonte pas vers une adresse avec une ancre (la page descend jusqu'à l'ancre)", () => {
    const scrollTo = vi.fn()
    vi.stubGlobal('scrollTo', scrollTo)
    render(
      <MemoryRouter initialEntries={['/silver-palace']}>
        <ScrollToTop />
        <Link to="/#games">All games</Link>
      </MemoryRouter>,
    )
    scrollTo.mockClear()

    fireEvent.click(screen.getByRole('link', { name: 'All games' }))

    expect(scrollTo).not.toHaveBeenCalled()
  })
})
