import { vi } from 'vitest'

// Données d'essai pour les tests du front : même forme que la réponse de GET /api/games/silver-palace.
// Les tests n'appellent jamais le vrai back : fetch est simulé et renvoie ces données.

export const SILVER_PALACE = {
  slug: 'silver-palace',
  name: 'Silver Palace',
  description: 'Characters, tier list, weapons, artefacts and guides for Silver Palace.',
  logo: '/images/silver-palace/logo/silver-palace.svg',
  banner: '/images/silver-palace/background/silver-palace.webp',
  notice: 'Data based on the closed beta test (CBT2).',
  // cardStyle et hasDetails : réglages d'affichage des listes (colonnes card_style et has_details).
  // filters : les filtres de la liste (table category_filters), une liste vide s'il n'y en a pas.
  categories: [
    {
      slug: 'characters', name: 'Characters', description: 'Profiles, skills & builds',
      image: '/images/silver-palace/characters/cinderella.webp',
      intro: 'Every Silver Palace character.', itemName: 'character',
      cardStyle: 'portrait', hasDetails: true,
      filters: [
        { attribute: 'element', label: 'Element', iconFolder: 'elements' },
        { attribute: 'role', label: 'Role', iconFolder: 'roles' },
      ],
    },
    {
      slug: 'weapons', name: 'Weapons', description: 'Mysteries, 3★ to 5★',
      image: '/images/silver-palace/weapons/cinderella.webp',
      intro: 'Every Silver Palace weapon (Mysteries). Filter by rarity or search by name, then open a weapon sheet.',
      itemName: 'weapon', cardStyle: 'card', hasDetails: true, filters: [],
    },
    {
      slug: 'artefacts', name: 'Artefacts', description: 'Sets and effects', image: null,
      intro: 'Every Silver Palace artefact and what it does.', itemName: 'artefact',
      cardStyle: 'tile', hasDetails: true, filters: [],
    },
    {
      slug: 'epiphanies', name: 'Epiphanies', description: 'Every epiphany card', image: null,
      intro: 'Every Silver Palace epiphany.', itemName: 'epiphany',
      cardStyle: 'contain', hasDetails: true, filters: [],
    },
    {
      slug: 'catalysts', name: 'Catalysts', description: 'Materials & sources', image: null,
      intro: 'Every Silver Palace catalyst and where to find it.', itemName: 'catalyst',
      cardStyle: 'tile', hasDetails: false, filters: [],
    },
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
  // Le jeu a une tier list : le lien « Tier list » est affiché (sidebar, tuiles, bouton du hero)
  hasTierList: true,
}

// Même forme que GET /api/games/silver-palace/tier-list (version courte de la maquette).
// Le tier C est décrit mais vide ; Rex n'a pas d'image card (image de secours).
const tierEntry = (slug, name, rarity, withCard = true) => ({
  category: 'characters', slug, name, shortName: null, rarity,
  image: `/images/silver-palace/characters/${slug}.webp`,
  attributes: withCard ? { images: { card: `/images/silver-palace/characters/${slug}_card.webp` } } : {},
})
export const TIER_LIST = {
  title: 'Tier list',
  intro: 'Every character ranked by overall performance, updated with each patch.',
  patch: 'CBT2',
  updatedAt: '2026-11-25T00:00:00Z',
  tiers: [
    { tier: 'SSS', label: 'Top of the meta', description: 'The very best.', entries: [tierEntry('cinderella', 'Cinderella', 5)] },
    { tier: 'A', label: 'Strong', description: 'Great performers.', entries: [tierEntry('rex', 'Rex', 5, false), tierEntry('alf', 'Alf', 4)] },
    { tier: 'C', label: 'Situational', description: 'Only shines in specific content.', entries: [] },
  ],
}

// Même forme que GET /api/games : les jeux disponibles d'abord, puis les jeux « Coming soon »
export const GAMES = [
  {
    slug: 'silver-palace', name: 'Silver Palace',
    logo: '/images/silver-palace/logo/silver-palace.svg',
    banner: '/images/silver-palace/background/silver-palace.webp',
    tagline: 'Characters · Tier list · Guides · Builds', comingSoon: false,
  },
  {
    slug: 'genshin-impact', name: 'Genshin Impact',
    logo: '/images/genshin-impact/logo/genshin-impact.svg',
    banner: '/images/genshin-impact/background/genshin-impact.webp',
    tagline: null, comingSoon: true,
  },
]

// Même forme que GET /api/games/silver-palace/weapons (déjà triée par rareté puis par nom).
// attributes : les valeurs simples du détail MongoDB (identité "saviour" pour 3 armes sur 4)
export const WEAPONS = [
  { slug: 'bloodbath', name: 'The Bloodbath Mystery', shortName: 'Bloodbath', rarity: 5, image: '/images/silver-palace/weapons/bloodbath.webp', attributes: { identity: 'saviour' } },
  { slug: 'chivalry', name: 'The Chivalry Mystery', shortName: 'Chivalry', rarity: 5, image: '/images/silver-palace/weapons/chivalry.webp', attributes: {} },
  { slug: 'bitter-tea', name: 'The Bitter Tea Mystery', shortName: 'Bitter Tea', rarity: 4, image: '/images/silver-palace/weapons/bitter-tea.webp', attributes: { identity: 'saviour' } },
  { slug: 'bullet', name: 'The Bullet Mystery', shortName: 'Bullet', rarity: 3, image: null, attributes: { identity: 'saviour' } },
]

// Même forme que GET /api/games/silver-palace/characters (5 personnages pour garder les tests courts).
// images est un objet plat { card, full } ; Rex n'en a pas, pour vérifier l'image de secours.
const card = (slug) => ({
  card: `/images/silver-palace/characters/${slug}_card.webp`,
  full: `/images/silver-palace/characters/${slug}_full.webp`,
})
export const CHARACTERS = [
  { slug: 'cinderella', name: 'Cinderella', shortName: null, rarity: 5, image: '/images/silver-palace/characters/cinderella.webp', attributes: { element: 'ignis', role: 'striker-dps', identity: 'outlaw', images: card('cinderella') } },
  { slug: 'red-rose', name: 'Red Rose', shortName: null, rarity: 5, image: '/images/silver-palace/characters/red-rose.webp', attributes: { element: 'ignis', role: 'combat-support', identity: 'saviour', images: card('red-rose') } },
  { slug: 'rex', name: 'Rex', shortName: null, rarity: 5, image: '/images/silver-palace/characters/rex.webp', attributes: { element: 'fulmen', role: 'resonance-dps', identity: 'hero' } },
  { slug: 'alf', name: 'Alf', shortName: null, rarity: 4, image: '/images/silver-palace/characters/alf.webp', attributes: { element: 'ignis', role: 'break-suppressor', identity: 'hero', images: card('alf') } },
  { slug: 'grimm', name: 'Grimm', shortName: null, rarity: 4, image: '/images/silver-palace/characters/grimm.webp', attributes: { element: 'fulmen', role: 'combat-support', identity: 'witness', images: card('grimm') } },
]

// Même forme que GET /api/games/silver-palace/artefacts : pas de rareté.
// summary est un texte traduit { en: … } ; une fiche sur deux n'en a pas.
export const ARTEFACTS = [
  { slug: 'city-grime-alliance', name: 'City Grime Alliance', shortName: null, rarity: null, image: '/images/silver-palace/artefacts/city-grime-alliance.webp', attributes: { pieces: 4, summary: { en: '+8% DMG for every teammate.' } } },
  { slug: 'elitism', name: 'Elitism', shortName: null, rarity: null, image: '/images/silver-palace/artefacts/elitism.webp', attributes: {} },
]

// Même forme que GET /api/games/silver-palace/epiphanies : une seule rareté (5★)
export const EPIPHANIES = [
  { slug: 'bloodline-feud', name: 'Bloodline Feud', shortName: null, rarity: 5, image: '/images/silver-palace/epiphanies/bloodline-feud.webp', attributes: {} },
  { slug: 'cinderella', name: 'Cinderella', shortName: null, rarity: 5, image: '/images/silver-palace/epiphanies/cinderella.webp', attributes: {} },
]

// Même forme que GET /api/games/silver-palace/catalysts : pas de rareté, pas de nom court
export const CATALYSTS = [
  { slug: 'alkali', name: 'Alkali', shortName: null, rarity: null, image: '/images/silver-palace/catalysts/alkali.webp', attributes: {} },
  { slug: 'tin', name: 'Tin', shortName: null, rarity: null, image: '/images/silver-palace/catalysts/tin.webp', attributes: {} },
]

// Même forme que GET /api/games/silver-palace/weapons/bloodbath (3 raffinements pour garder le test court)
export const BLOODBATH = {
  game: 'silver-palace',
  category: 'weapons',
  slug: 'bloodbath',
  name: 'The Bloodbath Mystery',
  rarity: 5,
  image: '/images/silver-palace/weapons/bloodbath.webp',
  data: {
    identity: 'saviour',
    stats: [
      { stat: 'HP', value: '24,000' },
      { stat: 'ATK', value: '2,400' },
      { stat: 'ATK %', value: '24%' },
    ],
    effect: {
      name: { en: 'The Bloodbath' },
      refinements: [
        { en: 'The wielder gains 24% ATK.' },
        { en: 'The wielder gains 28% ATK.' },
        { en: 'The wielder gains 32% ATK.' },
      ],
    },
  },
}

// Même forme que GET /api/games/silver-palace/epiphanies/bloodline-feud
export const BLOODLINE_FEUD = {
  game: 'silver-palace',
  category: 'epiphanies',
  slug: 'bloodline-feud',
  name: 'Bloodline Feud',
  rarity: 5,
  image: '/images/silver-palace/epiphanies/bloodline-feud.webp',
  data: {
    level: 70,
    stats: [
      { stat: 'DMG Bonus', value: '19.50%' },
      { stat: 'ATK %', value: '18%' },
      { stat: 'Amplitude Coefficient', value: '22.50%' },
      { stat: 'Amplitude Multiplier', value: '56.25%' },
    ],
    effect: { en: 'The holder gains +15% Amplitude Coefficient.' },
  },
}

// Même forme que GET /api/games/silver-palace/artefacts/city-grime-alliance
// (3 niveaux et 2 pièces au lieu de 5 et 4, pour garder le test court)
export const CITY_GRIME = {
  game: 'silver-palace',
  category: 'artefacts',
  slug: 'city-grime-alliance',
  name: 'City Grime Alliance',
  rarity: null,
  image: '/images/silver-palace/artefacts/city-grime-alliance.webp',
  data: {
    pieces: 4,
    setEffect: { en: "Every teammate who shares the holder's Reactor Attribute deals +8% DMG." },
    levels: [20, 60, 80],
    pieceStats: [
      {
        piece: 'Head',
        stats: [
          { stat: 'DEF', percent: false, values: [34.83, 97.27, 132] },
          { stat: 'HP %', percent: true, values: [2.53, 8.84, 12] },
        ],
      },
      {
        piece: 'Neck',
        stats: [
          { stat: 'HP', percent: false, values: [186.28, 649.95, 882] },
        ],
      },
    ],
  },
}

// Même forme que GET /api/games/silver-palace/characters/cinderella
// (3 niveaux, 2 compétences, 2 bonus et 2 psyches au lieu de 6, 5, 3 et 6, pour garder les tests courts)
export const CINDERELLA = {
  game: 'silver-palace',
  category: 'characters',
  slug: 'cinderella',
  name: 'Cinderella',
  rarity: 5,
  image: '/images/silver-palace/characters/cinderella.webp',
  data: {
    images: card('cinderella'),
    element: 'ignis',
    role: 'striker-dps',
    identity: 'outlaw',
    alias: { en: 'Ashley' },
    levels: [1, 40, 80],
    levelStats: [
      { stat: 'Base HP', values: [739, 3068, 5433] },
      { stat: 'Base ATK', values: [95, 394, 699] },
      { stat: 'Base DEF', values: [22, 248, 485] },
    ],
    skillLevel: 20,
    skills: [
      {
        type: 'basic-attack',
        name: { en: 'Double-Quenched Blade' },
        description: { en: 'A 5-hit Ignis combo.' },
        multipliers: [{ label: { en: '5th hit' }, value: '338.73%' }],
      },
      {
        type: 'passive',
        name: { en: 'Thermal Rampage' },
        description: { en: 'Gains +35% CRIT Rate while Quenched.' },
        multipliers: [],
      },
    ],
    bonuses: [
      { stat: 'CRIT DMG', value: '37.50%' },
      { stat: 'CRIT Rate', value: '20.00%' },
    ],
    psyches: [
      { level: 1, name: { en: 'Riddle-Sealed Heart' }, description: { en: 'Each Re-Smelt shot stacks +1.5% ATK.' } },
      { level: 2, name: { en: 'The Stolen Silver Allegory' }, description: { en: 'Rapid-fire shots cost 50% less.' } },
    ],
  },
}

// Les adresses appelées par la page, sans GET /api/games chargé par le footer de chaque page.
// Pour vérifier qu'une page n'appelle pas une route en trop, sans compter le footer.
export function pageCalls(fetchMock) {
  return fetchMock.mock.calls.map(([url]) => url).filter((url) => url !== '/api/games')
}

// Crée une fausse réponse HTTP, comme celle que fetch renverrait
export function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// ----- Comptes (étape 3) -----

// Même forme que la réponse de GET /api/me et de POST /api/auth/login
export const TEST_USER = {
  username: 'ashley',
  email: 'ashley@example.com',
  role: 'USER',
  createdAt: '2026-11-26T10:00:00Z',
}

// Même compte, avec le rôle ADMIN (espace admin, étape 4)
export const ADMIN_USER = { ...TEST_USER, username: 'admin-ashley', role: 'ADMIN' }

// Même forme que GET /api/admin/games/silver-palace/weapons/bloodbath : la fiche à modifier,
// avec shortName, releaseDate, updatedAt et version (verrou optimiste)
export const ADMIN_BLOODBATH = {
  game: 'silver-palace', category: 'weapons', slug: 'bloodbath',
  name: 'The Bloodbath Mystery', shortName: 'Bloodbath', rarity: 5,
  image: '/images/silver-palace/weapons/bloodbath.webp', releaseDate: null,
  updatedAt: null, version: 3, data: BLOODBATH.data,
}

// Réponse d'erreur au format ProblemDetail, comme le back
export function problemResponse(status, detail, errors) {
  return jsonResponse({ type: 'about:blank', status, detail, ...(errors && { errors }) }, status)
}

// Réponse vide (204 No Content) : logout, csrf
export function emptyResponse() {
  return new Response(null, { status: 204 })
}

// Faux back pour les tests du compte : répond selon l'adresse et la méthode.
//   me     : l'utilisateur renvoyé par GET /api/me, ou null pour un visiteur (401)
//   routes : réponses en plus, par "MÉTHODE /api/chemin", par exemple
//            { 'POST /api/auth/login': () => jsonResponse(TEST_USER) }
// Le reste : la liste des jeux pour /api/games, le détail de Silver Palace pour les autres GET.
export function accountFetchMock({ me = null, routes = {} } = {}) {
  return vi.fn((url, options = {}) => {
    const key = `${options.method ?? 'GET'} ${url}`
    if (routes[key]) return Promise.resolve(routes[key](options))
    if (url === '/api/me') {
      return Promise.resolve(me ? jsonResponse(me) : problemResponse(401, 'Authentication required.'))
    }
    if (url === '/api/auth/csrf' || key === 'POST /api/auth/logout') return Promise.resolve(emptyResponse())
    if (url === '/api/games') return Promise.resolve(jsonResponse(GAMES))
    return Promise.resolve(jsonResponse(SILVER_PALACE))
  })
}

// Cookie CSRF dans le faux navigateur (jsdom), comme celui que pose le back
export function setCsrfCookie(value = 'test-csrf-token') {
  document.cookie = `XSRF-TOKEN=${value}; path=/`
}

export function clearCsrfCookie() {
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
}
