// @vitest-environment node
// (ce test lit des fichiers sur le disque : il tourne dans Node, pas dans le faux navigateur jsdom)

// Vérifie que les images de public/ correspondent au jeu d'essai du back (silver-palace.json) :
// chaque image attendue existe, et aucune image de fiche n'est inutilisée.
// Le JSON est la source des données : si ce test passe, aucune image ne manque sur le site.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// import.meta.dirname = dossier de ce fichier (frontend/src)
const frontendDir = path.resolve(import.meta.dirname, '..')
const publicDir = path.join(frontendDir, 'public')
const seedFile = path.join(frontendDir, '..', 'backend', 'src', 'main', 'resources', 'db', 'seed', 'silver-palace.json')

const seed = JSON.parse(readFileSync(seedFile, 'utf8'))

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

describe('images du jeu d\'essai', () => {
  it('chaque image attendue existe dans public/', () => {
    const missing = expectedImages().filter((image) => !existsSync(path.join(publicDir, image)))

    expect(missing).toEqual([])
  })

  it('chaque fichier d\'un dossier de catégorie est utilisé par une fiche', () => {
    const expected = new Set(expectedImages())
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

  it('les noms de fichiers respectent la convention (minuscules, chiffres, tirets, variantes _card/_full)', () => {
    const invalid = []
    for (const category of seed.categories) {
      const folder = path.join(publicDir, 'images', seed.slug, category.slug)
      for (const file of readdirSync(folder)) {
        if (!/^[a-z0-9]+(-[a-z0-9]+)*(_card|_full)?\.webp$/.test(file)) invalid.push(file)
      }
    }

    expect(invalid).toEqual([])
  })
})
