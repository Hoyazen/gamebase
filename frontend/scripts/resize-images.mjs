// Crée les versions réduites des images (<fichier>.<largeur>w.webp). Lancer avec npm run images
// après avoir ajouté ou modifié une image. Les dossiers viennent des fichiers du jeu d'essai.
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {
  BACKGROUND_IMAGE_WIDTH, BACKGROUND_THUMB_WIDTH, FULL_IMAGE_WIDTHS, isResizedImage, LIST_IMAGE_WIDTH, LOGO_SOURCE, LOGO_WIDTH, resizedImage,
} from '../src/imageFiles.js'

const frontendDir = path.resolve(import.meta.dirname, '..')
const publicDir = path.join(frontendDir, 'public')
const seedDir = path.join(frontendDir, '..', 'backend', 'src', 'main', 'resources', 'db', 'seed')

// la différence avec l'original ne se voit pas
const QUALITY = 80

// { source: chemin de l'original, width }
function resizeTasks() {
  const tasks = [{ source: LOGO_SOURCE, width: LOGO_WIDTH }]

  for (const seedFile of readdirSync(seedDir).filter((name) => name.endsWith('.json'))) {
    const seed = JSON.parse(readFileSync(path.join(seedDir, seedFile), 'utf8'))

    // fonds : deux versions réduites
    const backgroundFolder = `/images/${seed.slug}/background`
    if (existsSync(path.join(publicDir, backgroundFolder))) {
      for (const fileName of readdirSync(path.join(publicDir, backgroundFolder))) {
        if (!fileName.endsWith('.webp') || isResizedImage(fileName)) continue
        for (const width of [BACKGROUND_IMAGE_WIDTH, BACKGROUND_THUMB_WIDTH]) {
          tasks.push({ source: `${backgroundFolder}/${fileName}`, width })
        }
      }
    }

    for (const category of seed.categories ?? []) {
      const folder = `/images/${seed.slug}/${category.slug}`
      if (!existsSync(path.join(publicDir, folder))) continue

      for (const fileName of readdirSync(path.join(publicDir, folder))) {
        // jamais une version déjà réduite
        if (!fileName.endsWith('.webp') || isResizedImage(fileName)) continue
        const widths = fileName.endsWith('_full.webp') ? FULL_IMAGE_WIDTHS : [LIST_IMAGE_WIDTH]
        for (const width of widths) tasks.push({ source: `${folder}/${fileName}`, width })
      }
    }
  }
  return tasks
}

let created = 0
let upToDate = 0
for (const { source, width } of resizeTasks()) {
  const input = path.join(publicDir, source)
  const output = path.join(publicDir, resizedImage(source, width))

  // déjà à jour
  if (existsSync(output) && statSync(output).mtimeMs >= statSync(input).mtimeMs) {
    upToDate++
    continue
  }

  const { width: originalWidth } = await sharp(input).metadata()
  if (originalWidth <= width) {
    // Déjà assez petite : on copie (réencoder ne la rendrait pas plus légère, et on n'agrandit jamais)
    copyFileSync(input, output)
  } else {
    await sharp(input).resize({ width }).webp({ quality: QUALITY }).toFile(output)
  }
  console.log(`créé : ${resizedImage(source, width)}`)
  created++
}

console.log(`${created} image(s) créée(s), ${upToDate} déjà à jour.`)
