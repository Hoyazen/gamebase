import { imageVariable } from '../imageStyle.js'
import './PageHero.css'

// En-tête des pages de liste : petit titre orange, grand titre avec un point orange, introduction.
// Props :
//   eyebrow : le petit titre orange ("Silver Palace")
//   title   : le grand titre ("Weapons")
//   intro   : la phrase d'introduction (facultative)
//   banner  : l'image de fond (la bannière du jeu, facultative)
function PageHero({ eyebrow, title, intro, banner }) {
  return (
    <section className="page-hero hero-banner" style={imageVariable('--hero-image', banner)}>
      <div className="page-hero__content">
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="page-hero__title">
          {title}
          <span className="page-hero__dot" aria-hidden="true">.</span>
        </h1>
        {intro && <p className="page-hero__intro">{intro}</p>}
      </div>
    </section>
  )
}

export default PageHero
