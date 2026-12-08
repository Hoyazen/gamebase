import { Link } from 'react-router'
import EntryImage from './EntryImage.jsx'
import './EntryCard.css'

// Carte d'une fiche dans une grille. Sans to, c'est un simple bloc.
// Variantes : compact (Related), contain, portrait, icon, small (tier list), dimmed (filtre Highlight).
function EntryCard({
  to, name, image, rarity, compact = false, contain = false, portrait = false, icon = false, small = false, dimmed = false,
}) {
  // survol seulement si la carte est cliquable
  let className = to ? 'entry-card card' : 'entry-card'
  if (rarity) className += ` entry-card--rarity-${rarity}`
  if (compact) className += ' entry-card--compact'
  if (contain) className += ' entry-card--contain'
  if (portrait) className += ' entry-card--portrait'
  if (icon) className += ' entry-card--icon'
  if (small) className += ' entry-card--small'
  if (dimmed) className += ' entry-card--dimmed'

  const content = (
    <>
      <div className="entry-card__media">
        {/* alt vide : le nom est écrit dessous */}
        <EntryImage src={image} className="entry-card__img" />
        {rarity && !compact && <span className="entry-card__badge">{rarity}★</span>}
      </div>
      {rarity && <span className="entry-card__bar" aria-hidden="true" />}
      <div className="entry-card__body">
        <span className="entry-card__name">{name}</span>
      </div>
    </>
  )

  return to
    ? <Link to={to} className={className}>{content}</Link>
    : <div className={className}>{content}</div>
}

export default EntryCard
