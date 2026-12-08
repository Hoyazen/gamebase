import { Link } from 'react-router'
import './EntryHero.css'

// En-tête des fiches : retour à la liste, titre, badges, infos, et l'image à droite.
// imageStyle : "cover", "contain", "icon" ou "portrait" selon la maquette de la fiche.
function EntryHero({ backTo, backLabel, title, subtitle, image, tags, meta, imageStyle = 'cover', favorite, children }) {
  return (
    <section className={`entry-hero entry-hero--${imageStyle}`}>
      <div className="entry-hero__wrap">
        <div className="entry-hero__content">
          <Link to={backTo} className="entry-hero__back">{backLabel}</Link>
          {/* Groupés : plus proches entre eux (8px) que du reste (18px) */}
          <div className="entry-hero__titles">
            <h1 className="entry-hero__title">{title}</h1>
            {subtitle && <span className="entry-hero__subtitle">{subtitle}</span>}
          </div>
          {favorite}
          {tags && <div className="entry-hero__tags">{tags}</div>}
          {meta && <div className="entry-hero__meta">{meta}</div>}
        </div>
        {/* Décorative : le nom est déjà dans le titre */}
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
