// Formulaire de fiche (admin) : valeurs, vérifications avant envoi et corps de la requête.
// Mêmes règles et messages que le back, qui revérifie tout de toute façon.

// mêmes regex que SlugRules et ImageRules
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const IMAGE_PATTERN = /^\/images\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+(_[a-z]+)?\.webp$/

// tailles des colonnes
export const SLUG_MAX = 100
export const NAME_MAX = 150
export const SHORT_NAME_MAX = 100

export function defaultImagePath(gameSlug, categorySlug, entrySlug) {
  return `/images/${gameSlug}/${categorySlug}/${entrySlug}.webp`
}

// Formulaire vide. Tout est en texte, comme dans les champs HTML.
export const EMPTY_ENTRY_VALUES = {
  slug: '', name: '', shortName: '', rarity: '', image: '', releaseDate: '', data: '{}',
}

// null devient "" ; data est indenté pour être lisible
export function entryToValues(entry) {
  return {
    slug: entry.slug,
    name: entry.name,
    shortName: entry.shortName ?? '',
    rarity: entry.rarity == null ? '' : String(entry.rarity),
    image: entry.image ?? '',
    releaseDate: entry.releaseDate ?? '',
    data: formatData(entry.data ?? {}),
  }
}

export function formatData(data) {
  return JSON.stringify(data, null, 2)
}

// Renvoie { data } ou { error }. Le message de JSON.parse donne souvent la position de la faute.
export function parseData(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch (error) {
    return { error: `must be valid JSON (${error.message})` }
  }
  // null et les listes sont aussi des "object"
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return { error: 'must be a JSON object, between { and }' }
  }
  return { data }
}

// Erreurs par champ, comme les 400 du back. Le slug n'est demandé qu'à la création.
export function entryFormErrors(values, isNew) {
  const errors = {}
  if (isNew) {
    if (!values.slug) errors.slug = 'must not be blank'
    else if (values.slug.length > SLUG_MAX) errors.slug = `must be at most ${SLUG_MAX} characters`
    else if (!SLUG_PATTERN.test(values.slug)) errors.slug = 'must contain only lowercase letters, digits and hyphens'
  }
  if (!values.name.trim()) errors.name = 'must not be blank'
  else if (values.name.length > NAME_MAX) errors.name = `must be at most ${NAME_MAX} characters`
  if (values.shortName.length > SHORT_NAME_MAX) errors.shortName = `must be at most ${SHORT_NAME_MAX} characters`
  // facultative, entier >= 1
  if (values.rarity !== '' && !(Number.isInteger(Number(values.rarity)) && Number(values.rarity) >= 1)) {
    errors.rarity = 'must be a whole number, 1 or more'
  }
  if (values.image.trim() && !IMAGE_PATTERN.test(values.image.trim())) {
    errors.image = 'must be a path like /images/<game>/<folder>/<name>.webp'
  }
  const parsed = parseData(values.data)
  if (parsed.error) errors.data = parsed.error
  return errors
}

// Corps de la requête, à appeler seulement sans erreur. Champs vides -> null.
// Jeu et catégorie sont dans l'URL. version : pour le verrou optimiste.
export function entryRequestBody(values, { isNew, version }) {
  const body = {
    name: values.name.trim(),
    shortName: values.shortName.trim() || null,
    rarity: values.rarity === '' ? null : Number(values.rarity),
    image: values.image.trim() || null,
    // "" si vide
    releaseDate: values.releaseDate || null,
    data: parseData(values.data).data,
  }
  return isNew ? { slug: values.slug, ...body } : { version, ...body }
}

// Le back met le chemin de l'erreur en tête ("levelStats[1].values: …") : on le garde tel quel
const DATA_PATH_PREFIX = /^[A-Za-z0-9_\-[\].]+: /
export function dataErrorText(message) {
  const text = DATA_PATH_PREFIX.test(message) ? message : `Data ${message}`
  return text.endsWith('.') ? text : `${text}.`
}
