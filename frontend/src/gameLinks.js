// Rubriques d'un jeu dans l'ordre de la maquette, pour la sidebar et les tuiles.

const TIER_LIST = { kind: 'tier-list', slug: 'tier-list', name: 'Tier list', description: 'Best characters ranked' }
const GUIDES = { kind: 'guides', slug: 'guides', name: 'Guides', description: 'Beginner tips, teams & builds' }

export function buildGameLinks(game) {
  // déjà triées par position
  const links = game.categories.map((category) => (
    { ...category, kind: 'category', to: `/${game.slug}/${category.slug}` }))

  // Tier list juste après la première catégorie, sans nom de catégorie en dur
  if (game.hasTierList) {
    links.splice(1, 0, { ...TIER_LIST, to: `/${game.slug}/tier-list` })
  }

  links.push({ ...GUIDES, to: `/${game.slug}/guides` })
  return links
}
