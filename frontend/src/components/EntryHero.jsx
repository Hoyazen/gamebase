import { Link } from 'react-router'
import './EntryHero.css'

// En-tête des fiches détaillées (arme, artefact, epiphany, personnage) : lien de retour vers la liste,
// grand titre, badges, informations, et l'image de la fiche à droite, estompée vers la gauche.
// Props :
//   backTo, backLabel : lien de retour ("/silver-palace/weapons", "All weapons")
//   title             : le nom complet de la fiche
//   image             : l'image affichée à droite (facultative)
//   tags              : les badges (rareté, identité...), affichés sous le titre
//   meta              : les informations en petit ("Type Weapon"), affichées sous les badges
//                       (classe entry-hero__meta-label pour le mot gris "Type")
//   imageStyle        : la forme de l'image, selon la maquette de la fiche :
//                       "cover"   (par défaut) image carrée recadrée (arme, Bloodbath)
//                       "contain" image entière, sans recadrage (epiphany, Bloodline Feud)
//                       "icon"    petite icône centrée sur un halo, en-tête moins haut (artefact, City Grime)
function EntryHero({ backTo, backLabel, title, image, tags, meta, imageStyle = 'cover' }) {
  return (
    <section className={`entry-hero entry-hero--${imageStyle}`}>
      <div className="entry-hero__wrap">
        <div className="entry-hero__content">
          <Link to={backTo} className="entry-hero__back">{backLabel}</Link>
          <h1 className="entry-hero__title">{title}</h1>
          {tags && <div className="entry-hero__tags">{tags}</div>}
          {meta && <div className="entry-hero__meta">{meta}</div>}
        </div>
        {/* Image décorative (aria-hidden) : le nom est déjà dans le titre */}
        {image && (
          <div className="entry-hero__visual" aria-hidden="true">
            <img src={image} alt="" className="entry-hero__img" />
          </div>
        )}
      </div>
    </section>
  )
}

export default EntryHero
