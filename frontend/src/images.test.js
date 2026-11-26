// @vitest-environment node
// (ce test lit des fichiers sur le disque : il tourne dans Node, pas dans le faux navigateur jsdom)

// Vérifie que les images de public/ correspondent au jeu d'essai du back (silver-palace.json) :
// chaque image attendue existe, et aucune image de fiche n'est inutilisée.
// Le JSON est la source des données : si ce test passe, aucune image ne manque sur le site.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_IMAGE_WIDTH, BACKGROUND_THUMB_WIDTH, FULL_IMAGE_WIDTHS, isResizedImage, LIST_IMAGE_WIDTH, LOGO, resizedImage,
} from './imageFiles.js'

// import.meta.dirname = dossier de ce fichier (frontend/src)
const frontendDir = path.resolve(import.meta.dirname, '..')
const publicDir = path.join(frontendDir, 'public')
const seedDir = path.join(frontendDir, '..', 'backend', 'src', 'main', 'resources', 'db', 'seed')
const seedFile = path.join(seedDir, 'silver-palace.json')

const seed = JSON.parse(readFileSync(seedFile, 'utf8'))
// Tous les jeux du jeu d'essai (Silver Palace, Genshin Impact...) : pour les fonds
const allSeeds = readdirSync(seedDir)
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(readFileSync(path.join(seedDir, name), 'utf8')))

// Tous les chemins d'images que le jeu d'essai enregistre en base
function expectedImages() {
  const images = new Set([seed.logo, seed.banner])
  for (const category of seed.categories) {
    if (category.image) images.add(category.image)
    for (const entry of category.entries) {
      // Même convention que DevDataSeeder : /images/<jeu>/<catégorie>/<slug>.webp
      images.add(`/images/${seed.slug}/${category.slug}/${entry.slug}.webp`)
      // Variantes card et full des personnages, rangées dans data.images
      if (entry.data?.images) {
        images.add(entry.data.images.card)
        images.add(entry.data.images.full)
      }
    }
  }
  return [...images]
}

// Les versions réduites attendues (créées par npm run images, mêmes règles que scripts/resize-images.mjs) :
// .640w et .1024w pour les images _full, .320w pour les autres images des dossiers de catégories, et le logo.
function expectedResizedImages() {
  const resized = [LOGO]
  for (const image of expectedImages()) {
    const inCategoryFolder = seed.categories.some((category) => image.startsWith(`/images/${seed.slug}/${category.slug}/`))
    if (!inCategoryFolder) continue
    const widths = image.endsWith('_full.webp') ? FULL_IMAGE_WIDTHS : [LIST_IMAGE_WIDTH]
    for (const width of widths) resized.push(resizedImage(image, width))
  }
  return resized
}

describe('images du jeu d\'essai', () => {
  it('chaque image attendue existe dans public/', () => {
    const missing = expectedImages().filter((image) => !existsSync(path.join(publicDir, image)))

    expect(missing).toEqual([])
  })

  it('chaque version réduite existe (sinon : lancer npm run images)', () => {
    const missing = expectedResizedImages().filter((image) => !existsSync(path.join(publicDir, image)))

    expect(missing).toEqual([])
  })

  it('chaque fond (dossier background/ de chaque jeu) a ses versions .960w et .128w (sinon : lancer npm run images)', () => {
    const missing = []
    for (const game of allSeeds) {
      const folder = `/images/${game.slug}/background`
      if (!existsSync(path.join(publicDir, folder))) continue
      for (const file of readdirSync(path.join(publicDir, folder))) {
        // Seulement les originaux : x.webp, pas x.960w.webp
        if (!file.endsWith('.webp') || isResizedImage(file)) continue
        for (const width of [BACKGROUND_IMAGE_WIDTH, BACKGROUND_THUMB_WIDTH]) {
          const resized = resizedImage(`${folder}/${file}`, width)
          if (!existsSync(path.join(publicDir, resized))) missing.push(resized)
        }
      }
    }

    expect(missing).toEqual([])
  })

  it('chaque fichier d\'un dossier de catégorie est utilisé par une fiche, ou en est une version réduite', () => {
    const expected = new Set([...expectedImages(), ...expectedResizedImages()])
    const unused = []
    for (const category of seed.categories) {
      const folder = `/images/${seed.slug}/${category.slug}`
      for (const file of readdirSync(path.join(publicDir, folder))) {
        if (!expected.has(`${folder}/${file}`)) unused.push(`${folder}/${file}`)
      }
    }

    expect(unused).toEqual([])
  })

  it('chaque valeur d\'un filtre à icônes a son icône (/images/<jeu>/<dossier>/<valeur>.webp)', () => {
    const missing = []
    for (const category of seed.categories) {
      for (const filter of category.filters ?? []) {
        if (!filter.iconFolder) continue
        for (const entry of category.entries) {
          const value = entry.data?.[filter.attribute]
          const icon = `/images/${seed.slug}/${filter.iconFolder}/${value}.webp`
          if (value && !existsSync(path.join(publicDir, icon))) missing.push(icon)
        }
      }
    }

    expect(missing).toEqual([])
  })

  it('les noms de fichiers respectent la convention (minuscules, chiffres, tirets, variantes _card/_full, versions .<largeur>w)', () => {
    const invalid = []
    for (const category of seed.categories) {
      const folder = path.join(publicDir, 'images', seed.slug, category.slug)
      for (const file of readdirSync(folder)) {
        if (!/^[a-z0-9]+(-[a-z0-9]+)*(_card|_full)?(\.\d+w)?\.webp$/.test(file)) invalid.push(file)
      }
    }

    expect(invalid).toEqual([])
  })
})
