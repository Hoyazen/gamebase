import { backgroundSrcSet } from '../imageFiles.js'
import './HeroBackground.css'

// Fond d'un hero, à placer en premier dans un .hero-banner.
// Une vraie <img> plutôt qu'un fond CSS : c'est le LCP, on peut lui donner fetchPriority et un srcSet.
function HeroBackground({ image }) {
  return (
    <div className="hero-background">
      {image && (
        // décorative ; occupe au plus toute la largeur
        <img
          className="hero-background__image"
          src={image}
          srcSet={backgroundSrcSet(image)}
          sizes="100vw"
          fetchPriority="high"
          alt=""
        />
      )}
    </div>
  )
}

export default HeroBackground
