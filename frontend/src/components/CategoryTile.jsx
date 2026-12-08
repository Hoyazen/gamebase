import { Link } from 'react-router'
import { BookIcon } from './icons.jsx'
import './CategoryTile.css'

// Tuile de la section "Database" de la page jeu.
// cover : l'image remplit la case. icon : "letter" (tier list) ou "book" (guides) à la place d'une image.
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
