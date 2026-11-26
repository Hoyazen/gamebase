import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import HeroBackground from './HeroBackground.jsx'

describe('HeroBackground', () => {
  it('affiche la bannière en vraie image, prioritaire, avec sa version réduite', () => {
    const { container } = render(<HeroBackground image="/images/silver-palace/background/silver-palace.webp" />)

    const image = container.querySelector('img')
    expect(image).toHaveAttribute('src', '/images/silver-palace/background/silver-palace.webp')
    expect(image).toHaveAttribute('srcset',
      '/images/silver-palace/background/silver-palace.960w.webp 960w, /images/silver-palace/background/silver-palace.webp 1920w')
    expect(image).toHaveAttribute('fetchpriority', 'high')
    expect(image).toHaveAttribute('alt', '')
  })

  it('sans bannière, garde le calque du dégradé sans image', () => {
    const { container } = render(<HeroBackground />)

    expect(container.querySelector('.hero-background')).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
  })
})
