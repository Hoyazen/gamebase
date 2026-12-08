import { useState } from 'react'
import { LIST_IMAGE_WIDTH, LOGO, resizedImage } from '../imageFiles.js'
import './EntryImage.css'

// Image d'une fiche dans une carte, avec le logo estompé si l'image manque ou renvoie 404.
function EntryImage({ src, alt = '', className }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <span className="entry-image-fallback" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        <img src={LOGO} alt="" width="64" height="58" />
      </span>
    )
  }

  // 320 px suffisent (cartes < 200 px) ; lazy : chargée en approchant de la zone visible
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
