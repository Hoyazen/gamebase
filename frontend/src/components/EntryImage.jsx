import { useState } from 'react'
import './EntryImage.css'

// Image d'une fiche, avec une image par défaut (le logo Gamebase estompé) dans deux cas :
// la fiche n'a pas d'image en base, ou le fichier est introuvable (erreur 404 du serveur).
// Props :
//   src       : chemin de l'image (peut être null)
//   alt       : texte alternatif ("" si l'image est décorative, le nom étant déjà écrit à côté)
//   className : classe CSS de l'image (taille, cadrage)
// État :
//   failed : le navigateur n'a pas réussi à charger l'image
function EntryImage({ src, alt = '', className }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <span className="entry-image-fallback" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        <img src="/images/gamebase/logo.webp" alt="" />
      </span>
    )
  }

  // onError : appelé par le navigateur si le fichier ne peut pas être chargé
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />
}

export default EntryImage
