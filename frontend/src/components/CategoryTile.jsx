import { Link } from 'react-router'
import { BookIcon } from './icons.jsx'
import './CategoryTile.css'

// Tuile de la section "Database" de la page jeu.
// Props :
//   to          : lien de la rubrique
//   name        : "Weapons"
//   description : "Mysteries, 3★ to 5★" (facultative)
//   image       : chemin de l'image (facultatif : sans image, la case reste vide)
//   cover       : true = l'image remplit toute la case (portraits), false = image centrée plus petite
//   icon        : "letter" (le "S" de la tier list) ou "book" (Guides) à la place d'une image
function CategoryTile({ to, name, description, image, cover = false, icon }) {
  return (
    <Link to={to} className="tile card">
      <div className="tile__thumb">
        {image && <img src={image} alt="" className={cover ? 'tile__img tile__img--cover' : 'tile__img'} />}
        {icon === 'letter' && (
          <span className="tile__letter" aria-hidden="true">S</span>
        )}
        {icon === 'book' && (
          <span className="tile__icon">
            <BookIcon />
          </span>
        )}
      </div>
      <div className="tile__text">
        <span className="tile__name">{name}</span>
        {description && <span className="tile__desc">{description}</span>}
      </div>
    </Link>
  )
}

export default CategoryTile
