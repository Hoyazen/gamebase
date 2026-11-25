import { describe, expect, it } from 'vitest'
import { buildGameLinks } from './gameLinks.js'
import { SILVER_PALACE } from './testData.js'

describe('buildGameLinks', () => {
  it("place la tier list juste après la première catégorie et Guides à la fin, comme la maquette", () => {
    const links = buildGameLinks(SILVER_PALACE)

    expect(links.map((link) => link.slug)).toEqual(['characters', 'tier-list', 'weapons', 'artefacts', 'epiphanies', 'catalysts', 'guides'])
    expect(links.map((link) => link.to)).toEqual([
      '/silver-palace/characters',
      '/silver-palace/tier-list',
      '/silver-palace/weapons',
      '/silver-palace/artefacts',
      '/silver-palace/epiphanies',
      '/silver-palace/catalysts',
      '/silver-palace/guides',
    ])
  })

  it("n'ajoute pas de tier list si le jeu n'en a pas (hasTierList à false)", () => {
    const links = buildGameLinks({ ...SILVER_PALACE, hasTierList: false })

    expect(links.map((link) => link.slug)).not.toContain('tier-list')
  })

  it('ne dépend pas du nom de la première catégorie', () => {
    const game = { slug: 'other-game', hasTierList: true, categories: [{ slug: 'weapons', name: 'Weapons' }, { slug: 'heroes', name: 'Heroes' }] }

    expect(buildGameLinks(game).map((link) => link.slug)).toEqual(['weapons', 'tier-list', 'heroes', 'guides'])
  })

  it('met la tier list en premier si le jeu n\'a aucune catégorie', () => {
    const game = { slug: 'other-game', hasTierList: true, categories: [] }

    expect(buildGameLinks(game).map((link) => link.slug)).toEqual(['tier-list', 'guides'])
  })
})
