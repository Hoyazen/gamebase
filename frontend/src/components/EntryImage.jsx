import { useState } from 'react'
import { LIST_IMAGE_WIDTH, LOGO, resizedImage } from '../imageFiles.js'
import './EntryImage.css'

// Image d'une fiche dans une carte de liste (EntryCard, EntryTile : listes, "Related", tier list),
// avec une image par défaut (le logo Gamebase estompé) dans deux cas :
// la fiche n'a pas d'image en base, ou le fichier est introuvable (erreur 404 du serveur).
// Props :
//   src       : chemin de l'image d'origine, comme en base (peut être null)
//   alt       : texte alternatif ("" si l'image est décorative, le nom étant déjà écrit à côté)
//   className : classe CSS de l'image (taille, cadrage)
// État :
//   failed : le navigateur n'a pas réussi à charger l'image
function EntryImage({ src, alt = '', className }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <span className="entry-image-fallback" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        <img src={LOGO} alt="" width="64" height="58" />
      </span>
    )
  }

  // Version réduite de 320 px (.320w.webp, créée par npm run images) : les cartes font moins de 200 px de large.
  // loading="lazy" : le navigateur ne charge l'image que lorsqu'elle approche de la zone visible.
  // Les cartes visibles au départ sont chargées tout de suite, celles plus bas pendant le défilement.
  // onError : appelé par le navigateur si le fichier ne peut pas être chargé
  return (
    <img
      src={resizedImage(src, LIST_IMAGE_WIDTH)}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}

export default EntryImage
