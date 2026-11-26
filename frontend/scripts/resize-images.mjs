// Crée les versions réduites des images (convention <fichier>.<largeur>w.webp, voir src/imageFiles.js).
// Commande : npm run images (depuis frontend/). À lancer après avoir ajouté ou modifié une image.
//
// Quelles images :
//   - le logo de Gamebase → .128w ;
//   - dans le dossier de chaque catégorie d'un jeu du jeu d'essai (backend/.../db/seed/*.json) :
//       * les images _full (artwork des personnages) → .640w et .1024w,
//       * toutes les autres (icônes, images _card) → .320w, pour les listes ;
//   - dans le dossier background/ de chaque jeu : les fonds → .960w (heros et cartes sur téléphone)
//     et .128w (vignette de la sidebar de l'accueil).
// Les dossiers viennent des fichiers du jeu d'essai : un nouveau jeu ou une nouvelle catégorie
// est pris en compte sans modifier ce script.
//
// sharp (dépendance de développement) redimensionne et encode en webp. Il ne sert qu'ici,
// sur le poste du développeur : il n'est jamais envoyé au navigateur.
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {
  BACKGROUND_IMAGE_WIDTH, BACKGROUND_THUMB_WIDTH, FULL_IMAGE_WIDTHS, isResizedImage, LIST_IMAGE_WIDTH, LOGO_SOURCE, LOGO_WIDTH, resizedImage,
} from '../src/imageFiles.js'

const frontendDir = path.resolve(import.meta.dirname, '..')
const publicDir = path.join(frontendDir, 'public')
const seedDir = path.join(frontendDir, '..', 'backend', 'src', 'main', 'resources', 'db', 'seed')

// Qualité webp (0 à 100) : 80 est un bon compromis, la différence avec l'original ne se voit pas
const QUALITY = 80

// La liste des versions à créer : { source: chemin de l'original (comme en base), width }
function resizeTasks() {
  const tasks = [{ source: LOGO_SOURCE, width: LOGO_WIDTH }]

  for (const seedFile of readdirSync(seedDir).filter((name) => name.endsWith('.json'))) {
    const seed = JSON.parse(readFileSync(path.join(seedDir, seedFile), 'utf8'))

    // Fonds : tous les originaux du dossier background/ du jeu, en deux versions réduites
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
        // On ne réduit que les originaux, jamais une version déjà réduite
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

  // Déjà à jour : la version réduite est plus récente que l'original, on ne la refait pas
  if (existsSync(output) && statSync(output).mtimeMs >= statSync(input).mtimeMs) {
    upToDate++
    continue
  }

  const { width: originalWidth } = await sharp(input).metadata()
  if (originalWidth <= width) {
    // L'original n'est pas plus large que la taille demandée : on le copie tel quel.
    // Le réencoder ne le rendrait pas plus petit (souvent même plus lourd), et une image n'est jamais agrandie.
    // Git ne stocke qu'une fois deux fichiers identiques : la copie ne prend pas de place dans le dépôt.
    copyFileSync(input, output)
  } else {
    // La hauteur est calculée par sharp pour garder les proportions
    await sharp(input).resize({ width }).webp({ quality: QUALITY }).toFile(output)
  }
  console.log(`créé : ${resizedImage(source, width)}`)
  created++
}

console.log(`${created} image(s) créée(s), ${upToDate} déjà à jour.`)
