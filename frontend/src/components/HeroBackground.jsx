import { backgroundSrcSet } from '../imageFiles.js'
import './HeroBackground.css'

// Fond d'un hero : la bannière du jeu, sous un dégradé qui garde le texte lisible.
// À placer en premier enfant d'un bloc qui a la classe .hero-banner (global.css).
//
// Pourquoi une vraie balise <img> et pas un background CSS : c'est l'élément le plus grand
// de la page (le LCP). En fond CSS, le navigateur ne le télécharge qu'après avoir appliqué le style,
// sans priorité particulière. Une <img> peut avoir fetchPriority="high" (téléchargée avant les autres
// images) et un srcSet (le téléphone reçoit la version de 960 px au lieu de 1920 px).
//
// Props :
//   image : chemin de la bannière (facultatif : sans image, seul le dégradé reste)
function HeroBackground({ image }) {
  return (
    <div className="hero-background">
      {image && (
        // alt="" : image décorative, un lecteur d'écran l'ignore.
        // sizes="100vw" : le fond occupe au plus toute la largeur de l'écran.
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
