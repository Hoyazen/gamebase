import { Link } from 'react-router'
import './SectionHeading.css'

// Titre de section numéroté : "01 DATABASE ————— All characters".
// Props :
//   number : le numéro affiché en orange ("01"), facultatif (« How we rank » de la tier list n'en a pas)
//   title  : le titre
//   link   : facultatif, { to, label } pour le lien à droite
function SectionHeading({ number, title, link }) {
  return (
    <div className="section-heading">
      {number && <span className="section-heading__number">{number}</span>}
      <h2 className="section-heading__title">{title}</h2>
      <span className="section-heading__line" aria-hidden="true" />
      {link && (
        <Link to={link.to} className="section-heading__link">
          {link.label}
        </Link>
      )}
    </div>
  )
}

export default SectionHeading
