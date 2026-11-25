// Libellés affichés pour les valeurs stockées sous forme de slug dans MongoDB (Silver Palace).
// La base garde des slugs ("striker-dps") : ils servent aux filtres et aux noms des icônes
// (/images/silver-palace/roles/striker-dps.webp). Le texte affiché ("Striker DPS") est ici.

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

// Identité d'une arme (icône : /images/silver-palace/identities/<slug>.webp)
export const IDENTITY_LABELS = {
  guardian: 'Guardian',
  hero: 'Hero',
  outlaw: 'Outlaw',
  saviour: 'Saviour',
  victim: 'Victim',
  witness: 'Witness',
}

// Type d'une compétence de personnage : le libellé ("Basic Attack") et l'abréviation
// écrite dans le carré à gauche de la compétence ("ATK"), comme dans la maquette Cinderella
export const SKILL_TYPES = {
  'basic-attack': { label: 'Basic Attack', abbr: 'ATK' },
  skill: { label: 'Skill', abbr: 'SKL' },
  ultimate: { label: 'Ultimate', abbr: 'ULT' },
  'tactical-assault': { label: 'Tactical Assault', abbr: 'TA' },
  passive: { label: 'Passive', abbr: 'PAS' },
}

// Libellés selon le nom de l'attribut (colonne category_filters.attribute) : la page des listes
// retrouve ainsi les libellés d'un filtre sans connaître le nom de la catégorie.
// Un attribut absent d'ici affiche ses slugs tels quels (voir labelFor).
export const ATTRIBUTE_LABELS = {
  element: ELEMENT_LABELS,
  role: ROLE_LABELS,
  identity: IDENTITY_LABELS,
}

// Renvoie le libellé d'un slug, ou le slug lui-même s'il n'est pas dans la liste
// (une nouvelle valeur s'affiche quand même, en attendant d'ajouter son libellé ici)
export function labelFor(labels, slug) {
  return labels[slug] ?? slug
}
