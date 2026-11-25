// Construit la liste des rubriques d'un jeu, dans l'ordre de la maquette :
// Characters, Tier list, Weapons, Artefacts, Epiphanies, Catalysts, Guides.
// Utilisée à deux endroits (les liens de la sidebar et les tuiles de la page jeu),
// pour que l'ordre soit toujours le même.

// La tier list classe les personnages : elle est placée juste après la catégorie "characters"
const TIER_LIST = { kind: 'tier-list', slug: 'tier-list', name: 'Tier list', description: 'Best characters ranked' }
const GUIDES = { kind: 'guides', slug: 'guides', name: 'Guides', description: 'Beginner tips, teams & builds' }

export function buildGameLinks(game) {
  const links = []

  // Les catégories arrivent de l'API déjà triées par position
  for (const category of game.categories) {
    links.push({ ...category, kind: 'category', to: `/${game.slug}/${category.slug}` })
    if (category.slug === 'characters') {
      links.push({ ...TIER_LIST, to: `/${game.slug}/tier-list` })
    }
  }

  links.push({ ...GUIDES, to: `/${game.slug}/guides` })
  return links
}
