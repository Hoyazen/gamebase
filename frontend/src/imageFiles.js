// Images réduites : une version plus petite d'une image, rangée à côté de l'original.
// Convention de nom : <fichier>.<largeur>w.webp, par exemple bloodline-feud.320w.webp ou cinderella_full.1024w.webp.
// Le point ne peut apparaître ni dans un slug ni dans une variante (_card, _full) : le nom reste sans ambiguïté.
// La base garde le chemin de l'original, le front calcule le chemin réduit avec resizedImage().
// Les fichiers sont créés par `npm run images` (scripts/resize-images.mjs), qui lit les mêmes largeurs ici.

// Images des fiches dans les listes, les blocs "Related" et la tier list (icônes et images _card).
// Cartes d'environ 140 à 200 px de large, donc 320 px suffisent aussi sur un écran haute densité.
export const LIST_IMAGE_WIDTH = 320

// Artwork des personnages (_full) : deux versions réduites, plus l'original
export const FULL_IMAGE_WIDTHS = [640, 1024]
// Largeur des fichiers _full d'origine (tous en 2048 × 2048 dans le jeu d'essai)
export const FULL_IMAGE_ORIGINAL_WIDTH = 2048

// Fonds des heros (dossiers background/) : originaux en 1920 px, plus une version de 960 px
// pour les téléphones (un écran de 390 px de large en densité 2 a besoin d'environ 780 px)
export const BACKGROUND_IMAGE_WIDTH = 960
export const BACKGROUND_ORIGINAL_WIDTH = 1920
// Vignette d'un jeu dans la sidebar de l'accueil (SiteNav) : affichée en 34 px,
// 128 px suffisent jusqu'à un écran de densité 3 (34 × 3 = 102 px)
export const BACKGROUND_THUMB_WIDTH = 128

// Logo de Gamebase : affiché en 64 px au maximum, 128 px pour un écran haute densité
export const LOGO_SOURCE = '/images/gamebase/logo.webp'
export const LOGO_WIDTH = 128

// Chemin de la version réduite : "/a/b.webp" → "/a/b.320w.webp".
// Un chemin vide ou qui n'est pas un .webp est renvoyé tel quel (pas de version réduite).
export function resizedImage(path, width) {
  if (!path || !path.endsWith('.webp')) return path
  return path.replace(/\.webp$/, `.${width}w.webp`)
}

// Vrai si le nom de fichier est une version réduite ("x.320w.webp"), et pas un original
export function isResizedImage(fileName) {
  return /\.\d+w\.webp$/.test(fileName)
}

// Valeur de l'attribut srcset d'une image _full : la liste des fichiers disponibles avec leur largeur.
// Le navigateur choisit lui-même le plus petit fichier assez grand pour la place affichée
// (donnée par l'attribut sizes) et pour la densité de l'écran.
export function fullImageSrcSet(path) {
  const resized = FULL_IMAGE_WIDTHS.map((width) => `${resizedImage(path, width)} ${width}w`)
  return [...resized, `${path} ${FULL_IMAGE_ORIGINAL_WIDTH}w`].join(', ')
}

// Valeur de l'attribut srcset d'un fond de hero : la version 960 px et l'original de 1920 px
export function backgroundSrcSet(path) {
  return `${resizedImage(path, BACKGROUND_IMAGE_WIDTH)} ${BACKGROUND_IMAGE_WIDTH}w, ${path} ${BACKGROUND_ORIGINAL_WIDTH}w`
}

// Logo de Gamebase en version réduite (sidebar, footer, login, image de secours, favicon)
export const LOGO = resizedImage(LOGO_SOURCE, LOGO_WIDTH)
