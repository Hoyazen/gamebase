// Formulaire d'une fiche (espace admin) : valeurs du formulaire, règles vérifiées dans le navigateur
// AVANT l'envoi, et corps de la requête envoyée au back.
// Les règles sont celles du back (EntryCreateRequest, EntryUpdateRequest, ImageRules, SlugRules),
// avec les mêmes messages. Ce n'est qu'un confort : le back revérifie tout, y compris les règles
// sur data que le navigateur ne contrôle pas (noms de clés, profondeur, taille, chemins d'images).

// Mêmes expressions que SlugRules.REGEX et ImageRules.REGEX côté Java
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const IMAGE_PATTERN = /^\/images\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+(_[a-z]+)?\.webp$/

// Tailles des colonnes de la base (comme les @Size du back)
export const SLUG_MAX = 100
export const NAME_MAX = 150
export const SHORT_NAME_MAX = 100

// Chemin d'image selon la convention du projet : /images/<jeu>/<catégorie>/<slug>.webp
export function defaultImagePath(gameSlug, categorySlug, entrySlug) {
  return `/images/${gameSlug}/${categorySlug}/${entrySlug}.webp`
}

// Valeurs d'un formulaire vide (nouvelle fiche). Tout est en texte, comme dans les champs HTML.
// data vaut "{}" : une fiche sans détail est valide.
export const EMPTY_ENTRY_VALUES = {
  slug: '', name: '', shortName: '', rarity: '', image: '', releaseDate: '', data: '{}',
}

// Valeurs du formulaire à partir d'une fiche de l'API (GET /api/admin/...).
// null devient "" (un champ HTML ne contient que du texte) ; data est écrit en JSON indenté
// de 2 espaces, plus facile à lire et à modifier qu'un JSON sur une seule ligne.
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

// Écrit un objet data en JSON indenté
export function formatData(data) {
  return JSON.stringify(data, null, 2)
}

// Lit le texte de la zone JSON. Renvoie { data } si c'est un objet JSON, sinon { error }.
// JSON.parse lance une erreur si le texte n'est pas du JSON : son message (qui dépend du navigateur)
// donne souvent la position de la faute, il est donc recopié.
export function parseData(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch (error) {
    return { error: `must be valid JSON (${error.message})` }
  }
  // typeof null vaut "object", et une liste est aussi un "object" : on les écarte à part
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return { error: 'must be a JSON object, between { and }' }
  }
  return { data }
}

// Erreurs du formulaire, rangées par nom de champ (même forme que les erreurs 400 du back).
// isNew : le slug n'est demandé qu'à la création (il ne change plus ensuite).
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
  // Rareté facultative. Number("4") = 4, Number("abc") = NaN ; Number.isInteger refuse NaN et 4.5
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

// Corps de la requête (POST ou PUT), à appeler seulement si entryFormErrors n'a rien trouvé.
// Les champs facultatifs laissés vides sont envoyés à null.
// Le jeu et la catégorie ne sont pas dans le corps : ils sont dans l'adresse (le back ignore
// de toute façon un champ en plus, protection contre le « mass assignment »).
//   isNew   : ajoute le slug (création)
//   version : la version lue en ouvrant le formulaire (modification, verrou optimiste)
export function entryRequestBody(values, { isNew, version }) {
  const body = {
    name: values.name.trim(),
    shortName: values.shortName.trim() || null,
    rarity: values.rarity === '' ? null : Number(values.rarity),
    image: values.image.trim() || null,
    // Champ date du navigateur : "2026-11-29", ou "" s'il est vide
    releaseDate: values.releaseDate || null,
    data: parseData(values.data).data,
  }
  return isNew ? { slug: values.slug, ...body } : { version, ...body }
}

// Une erreur de data écrite sous la zone JSON.
// Le back donne le chemin de l'erreur en tête ("levelStats[1].values: keys must…") : il est gardé
// tel quel, sans majuscule ajoutée, pour qu'on puisse le retrouver dans le JSON.
// Sans chemin, l'erreur concerne tout le contenu : "Data must be valid JSON (…)."
const DATA_PATH_PREFIX = /^[A-Za-z0-9_\-[\].]+: /
export function dataErrorText(message) {
  const text = DATA_PATH_PREFIX.test(message) ? message : `Data ${message}`
  return text.endsWith('.') ? text : `${text}.`
}
