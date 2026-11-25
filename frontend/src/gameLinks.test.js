import { describe, expect, it } from 'vitest'
import { buildGameLinks } from './gameLinks.js'
import { SILVER_PALACE } from './testData.js'

describe('buildGameLinks', () => {
  it("place la tier list juste après les personnages et Guides à la fin, comme la maquette", () => {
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

  it("n'ajoute pas de tier list si le jeu n'a pas de catégorie characters", () => {
    const game = { slug: 'other-game', categories: [{ slug: 'weapons', name: 'Weapons' }] }

    expect(buildGameLinks(game).map((link) => link.slug)).toEqual(['weapons', 'guides'])
  })
})
