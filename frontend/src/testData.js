// Données d'essai pour les tests du front : même forme que la réponse de GET /api/games/silver-palace.
// Les tests n'appellent jamais le vrai back : fetch est simulé et renvoie ces données.

export const SILVER_PALACE = {
  slug: 'silver-palace',
  name: 'Silver Palace',
  description: 'Characters, tier list, weapons, artefacts and guides for Silver Palace.',
  logo: '/images/silver-palace/logo/silver-palace.svg',
  banner: '/images/silver-palace/background/silver-palace.jpg',
  categories: [
    { slug: 'characters', name: 'Characters', description: 'Profiles, skills & builds', image: '/images/silver-palace/characters/cinderella.webp' },
    { slug: 'weapons', name: 'Weapons', description: 'Mysteries, 3★ to 5★', image: '/images/silver-palace/weapons/cinderella.webp' },
    { slug: 'catalysts', name: 'Catalysts', description: 'Materials & sources', image: null },
  ],
  latestCharacter: {
    game: 'silver-palace',
    category: 'characters',
    slug: 'cinderella',
    name: 'Cinderella',
    rarity: 5,
    image: '/images/silver-palace/characters/cinderella.webp',
    data: {
      images: {
        card: '/images/silver-palace/characters/cinderella_card.webp',
        full: '/images/silver-palace/characters/cinderella_full.webp',
      },
      element: 'ignis',
      role: 'striker-dps',
    },
  },
}

// Crée une fausse réponse HTTP, comme celle que fetch renverrait
export function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
