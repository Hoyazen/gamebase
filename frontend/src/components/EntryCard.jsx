import { Link } from 'react-router'
import EntryImage from './EntryImage.jsx'
import './EntryCard.css'

// Carte d'une fiche dans une grille : image carrée, badge de rareté, barre de couleur, nom.
// Props :
//   to      : lien vers la fiche
//   name    : le nom affiché (le nom court s'il existe : "Bloodbath")
//   image   : chemin de l'image (l'image par défaut est affichée s'il manque)
//   rarity  : nombre d'étoiles, facultatif (sans rareté : ni badge ni barre)
//   compact : version réduite des blocs "Related" (pas de badge sur l'image, nom plus petit),
//             car la rareté y est déjà écrite au début de la ligne
// La couleur de la rareté est donnée par la classe entry-card--rarity-5/4/3 (voir EntryCard.css).
function EntryCard({ to, name, image, rarity, compact = false }) {
  let className = 'entry-card card'
  if (rarity) className += ` entry-card--rarity-${rarity}`
  if (compact) className += ' entry-card--compact'

  return (
    <Link to={to} className={className}>
      <div className="entry-card__media">
        {/* alt vide : le nom est déjà écrit sous l'image */}
        <EntryImage src={image} className="entry-card__img" />
        {rarity && !compact && <span className="entry-card__badge">{rarity}★</span>}
      </div>
      {rarity && <span className="entry-card__bar" aria-hidden="true" />}
      <div className="entry-card__body">
        <span className="entry-card__name">{name}</span>
      </div>
    </Link>
  )
}

export default EntryCard
