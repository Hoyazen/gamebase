import { Link } from 'react-router'
import './EntryHero.css'

// En-tête des fiches détaillées (arme, artefact, epiphany, personnage) : lien de retour vers la liste,
// grand titre, badges, informations, et l'image de la fiche à droite, estompée vers la gauche.
// Props :
//   backTo, backLabel : lien de retour ("/silver-palace/weapons", "All weapons")
//   title             : le nom complet de la fiche
//   subtitle          : texte sous le titre (facultatif), par exemple le vrai nom d'un personnage ("Ashley")
//   image             : l'image affichée à droite (facultative)
//   tags              : les badges (rareté, identité...), affichés sous le titre
//   meta              : les informations en petit ("Type Weapon"), affichées sous les badges
//                       (classe entry-hero__meta-label pour le mot gris "Type")
//   imageStyle        : la forme de l'image, selon la maquette de la fiche :
//                       "cover"    (par défaut) image carrée recadrée (arme, Bloodbath)
//                       "contain"  image entière, sans recadrage (epiphany, Bloodline Feud)
//                       "icon"     petite icône centrée sur un halo, en-tête moins haut (artefact, City Grime)
//                       "portrait" image verticale, en-tête plus haut et titre plus grand (personnage, Cinderella)
//   children          : contenu ajouté tout en bas de l'en-tête, sous l'image (les onglets du personnage)
//   favorite          : le bouton favori (FavoriteButton), affiché sous le titre (facultatif)
function EntryHero({ backTo, backLabel, title, subtitle, image, tags, meta, imageStyle = 'cover', favorite, children }) {
  return (
    <section className={`entry-hero entry-hero--${imageStyle}`}>
      <div className="entry-hero__wrap">
        <div className="entry-hero__content">
          <Link to={backTo} className="entry-hero__back">{backLabel}</Link>
          {/* Le titre et le sous-titre sont groupés : ils sont plus proches entre eux (8px)
              que des autres éléments de l'en-tête (18px) */}
          <div className="entry-hero__titles">
            <h1 className="entry-hero__title">{title}</h1>
            {subtitle && <span className="entry-hero__subtitle">{subtitle}</span>}
          </div>
          {favorite}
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
      {children}
    </section>
  )
}

export default EntryHero
