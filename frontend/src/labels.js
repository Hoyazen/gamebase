// Libellés affichés pour les slugs stockés dans MongoDB ("striker-dps" -> "Striker DPS").

export const ELEMENT_LABELS = {
  alba: 'Alba',
  ferrugo: 'Ferrugo',
  fulmen: 'Fulmen',
  glacies: 'Glacies',
  gravitas: 'Gravitas',
  ignis: 'Ignis',
  radiatio: 'Radiatio',
}

export const ROLE_LABELS = {
  'striker-dps': 'Striker DPS',
  'resonance-dps': 'Resonance DPS',
  'break-suppressor': 'Break Suppressor',
  'combat-support': 'Combat Support',
  'survival-and-healing': 'Survival & Healing',
}

export const IDENTITY_LABELS = {
  guardian: 'Guardian',
  hero: 'Hero',
  outlaw: 'Outlaw',
  saviour: 'Saviour',
  victim: 'Victim',
  witness: 'Witness',
}

// libellé et abréviation du carré de la compétence ("ATK")
export const SKILL_TYPES = {
  'basic-attack': { label: 'Basic Attack', abbr: 'ATK' },
  skill: { label: 'Skill', abbr: 'SKL' },
  ultimate: { label: 'Ultimate', abbr: 'ULT' },
  'tactical-assault': { label: 'Tactical Assault', abbr: 'TA' },
  passive: { label: 'Passive', abbr: 'PAS' },
}

// Par nom d'attribut, pour ne pas dépendre du nom de la catégorie
export const ATTRIBUTE_LABELS = {
  element: ELEMENT_LABELS,
  role: ROLE_LABELS,
  identity: IDENTITY_LABELS,
}

// Slug inconnu : affiché tel quel
export function labelFor(labels, slug) {
  return labels[slug] ?? slug
}
