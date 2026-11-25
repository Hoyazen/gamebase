// Construit la liste des rubriques d'un jeu, dans l'ordre de la maquette :
// Characters, Tier list, Weapons, Artefacts, Epiphanies, Catalysts, Guides.
// Utilisée à deux endroits (les liens de la sidebar et les tuiles de la page jeu),
// pour que l'ordre soit toujours le même.

const TIER_LIST = { kind: 'tier-list', slug: 'tier-list', name: 'Tier list', description: 'Best characters ranked' }
const GUIDES = { kind: 'guides', slug: 'guides', name: 'Guides', description: 'Beginner tips, teams & builds' }

export function buildGameLinks(game) {
  // Les catégories arrivent de l'API déjà triées par position
  const links = game.categories.map((category) => (
    { ...category, kind: 'category', to: `/${game.slug}/${category.slug}` }))

  // La tier list n'apparaît que si le jeu en a une (hasTierList, calculé par le back).
  // Elle est placée juste après la première catégorie : on retrouve l'ordre de la maquette
  // (Characters, Tier list, ...) sans écrire de nom de catégorie dans le code.
  // splice(1, 0, x) insère x à l'index 1 ; sur une liste vide, il l'ajoute simplement au début.
  if (game.hasTierList) {
    links.splice(1, 0, { ...TIER_LIST, to: `/${game.slug}/tier-list` })
  }

  links.push({ ...GUIDES, to: `/${game.slug}/guides` })
  return links
}
