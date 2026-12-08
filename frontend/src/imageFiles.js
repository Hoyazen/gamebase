// Versions réduites : <fichier>.<largeur>w.webp à côté de l'original, créées par npm run images.
// La base garde l'original, le front calcule le chemin réduit.

// cartes de 140 à 200 px : 320 suffit même en haute densité
export const LIST_IMAGE_WIDTH = 320

// artwork des personnages
export const FULL_IMAGE_WIDTHS = [640, 1024]
export const FULL_IMAGE_ORIGINAL_WIDTH = 2048

// fonds des heros : 960 px pour les téléphones
export const BACKGROUND_IMAGE_WIDTH = 960
export const BACKGROUND_ORIGINAL_WIDTH = 1920
// vignette de 34 px dans la sidebar
export const BACKGROUND_THUMB_WIDTH = 128

export const LOGO_SOURCE = '/images/gamebase/logo.webp'
export const LOGO_WIDTH = 128

// "/a/b.webp" -> "/a/b.320w.webp". Pas un .webp : renvoyé tel quel.
export function resizedImage(path, width) {
  if (!path || !path.endsWith('.webp')) return path
  return path.replace(/\.webp$/, `.${width}w.webp`)
}

export function isResizedImage(fileName) {
  return /\.\d+w\.webp$/.test(fileName)
}

// srcset d'une image _full : le navigateur choisit le plus petit fichier suffisant
export function fullImageSrcSet(path) {
  const resized = FULL_IMAGE_WIDTHS.map((width) => `${resizedImage(path, width)} ${width}w`)
  return [...resized, `${path} ${FULL_IMAGE_ORIGINAL_WIDTH}w`].join(', ')
}

export function backgroundSrcSet(path) {
  return `${resizedImage(path, BACKGROUND_IMAGE_WIDTH)} ${BACKGROUND_IMAGE_WIDTH}w, ${path} ${BACKGROUND_ORIGINAL_WIDTH}w`
}

export const LOGO = resizedImage(LOGO_SOURCE, LOGO_WIDTH)
