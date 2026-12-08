import { vi } from 'vitest'

// Données d'essai des tests, même forme que l'API (fetch est simulé).

export const SILVER_PALACE = {
  slug: 'silver-palace',
  name: 'Silver Palace',
  description: 'Characters, tier list, weapons, artefacts and guides for Silver Palace.',
  logo: '/images/silver-palace/logo/silver-palace.svg',
  banner: '/images/silver-palace/background/silver-palace.webp',
  notice: 'Data based on the closed beta test (CBT2).',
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
  hasTierList: true,
}

// Le tier C est décrit mais vide ; Rex n'a pas d'image card.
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

export const WEAPONS = [
  { slug: 'bloodbath', name: 'The Bloodbath Mystery', shortName: 'Bloodbath', rarity: 5, image: '/images/silver-palace/weapons/bloodbath.webp', attributes: { identity: 'saviour' } },
  { slug: 'chivalry', name: 'The Chivalry Mystery', shortName: 'Chivalry', rarity: 5, image: '/images/silver-palace/weapons/chivalry.webp', attributes: {} },
  { slug: 'bitter-tea', name: 'The Bitter Tea Mystery', shortName: 'Bitter Tea', rarity: 4, image: '/images/silver-palace/weapons/bitter-tea.webp', attributes: { identity: 'saviour' } },
  { slug: 'bullet', name: 'The Bullet Mystery', shortName: 'Bullet', rarity: 3, image: null, attributes: { identity: 'saviour' } },
]

// Rex n'a pas d'images, pour tester l'image de secours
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

// summary sur une fiche sur deux
export const ARTEFACTS = [
  { slug: 'city-grime-alliance', name: 'City Grime Alliance', shortName: null, rarity: null, image: '/images/silver-palace/artefacts/city-grime-alliance.webp', attributes: { pieces: 4, summary: { en: '+8% DMG for every teammate.' } } },
  { slug: 'elitism', name: 'Elitism', shortName: null, rarity: null, image: '/images/silver-palace/artefacts/elitism.webp', attributes: {} },
]

export const EPIPHANIES = [
  { slug: 'bloodline-feud', name: 'Bloodline Feud', shortName: null, rarity: 5, image: '/images/silver-palace/epiphanies/bloodline-feud.webp', attributes: {} },
  { slug: 'cinderella', name: 'Cinderella', shortName: null, rarity: 5, image: '/images/silver-palace/epiphanies/cinderella.webp', attributes: {} },
]

export const CATALYSTS = [
  { slug: 'alkali', name: 'Alkali', shortName: null, rarity: null, image: '/images/silver-palace/catalysts/alkali.webp', attributes: {} },
  { slug: 'tin', name: 'Tin', shortName: null, rarity: null, image: '/images/silver-palace/catalysts/tin.webp', attributes: {} },
]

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

// Les appels d'une page, sans GET /api/games du footer
export function pageCalls(fetchMock) {
  return fetchMock.mock.calls.map(([url]) => url).filter((url) => url !== '/api/games')
}

export function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// ----- Comptes -----

export const TEST_USER = {
  username: 'ashley',
  email: 'ashley@example.com',
  role: 'USER',
  createdAt: '2026-11-26T10:00:00Z',
}

export const ADMIN_USER = { ...TEST_USER, username: 'admin-ashley', role: 'ADMIN' }

export const ADMIN_BLOODBATH = {
  game: 'silver-palace', category: 'weapons', slug: 'bloodbath',
  name: 'The Bloodbath Mystery', shortName: 'Bloodbath', rarity: 5,
  image: '/images/silver-palace/weapons/bloodbath.webp', releaseDate: null,
  updatedAt: null, version: 3, data: BLOODBATH.data,
}

export function problemResponse(status, detail, errors) {
  return jsonResponse({ type: 'about:blank', status, detail, ...(errors && { errors }) }, status)
}

export function emptyResponse() {
  return new Response(null, { status: 204 })
}

// Faux back des tests du compte. me : null pour un visiteur.
// routes : réponses en plus, par "MÉTHODE /api/chemin".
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

export function setCsrfCookie(value = 'test-csrf-token') {
  document.cookie = `XSRF-TOKEN=${value}; path=/`
}

export function clearCsrfCookie() {
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
}
