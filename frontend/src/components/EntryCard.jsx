import { Link } from 'react-router'
import EntryImage from './EntryImage.jsx'
import './EntryCard.css'

// Carte d'une fiche dans une grille : image carrée, badge de rareté, barre de couleur, nom.
// Props :
//   to      : lien vers la fiche, facultatif (sans lien : un simple bloc, voir EntryTile)
//   name    : le nom affiché (le nom court s'il existe : "Bloodbath")
//   image   : chemin de l'image (l'image par défaut est affichée s'il manque)
//   rarity  : nombre d'étoiles, facultatif (sans rareté : ni badge ni barre)
//   compact : version réduite des blocs "Related" (pas de badge sur l'image, nom plus petit),
//             car la rareté y est déjà écrite au début de la ligne
//   contain : image entière sur fond uni, au lieu d'être recadrée (cartes d'epiphany, maquette Epiphanies)
//   portrait : image en hauteur, au format des images "card" des personnages (maquette Characters)
//   icon    : petite icône de 64px centrée au-dessus du nom (bloc "Related artefacts", maquette CityGrime)
//   small   : petite carte en hauteur, image cadrée sur le haut, badge et nom plus petits (maquette TierList)
//   dimmed  : carte pâlie (filtre « Highlight » de la tier list : la carte reste visible mais passe au second plan)
// La couleur de la rareté est donnée par la classe entry-card--rarity-5/4/3 (voir EntryCard.css).
function EntryCard({
  to, name, image, rarity, compact = false, contain = false, portrait = false, icon = false, small = false, dimmed = false,
}) {
  // La classe "card" (survol, dans global.css) seulement si la carte est cliquable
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
        {/* alt vide : le nom est déjà écrit sous l'image */}
        <EntryImage src={image} className="entry-card__img" />
        {rarity && !compact && <span className="entry-card__badge">{rarity}★</span>}
      </div>
      {rarity && <span className="entry-card__bar" aria-hidden="true" />}
      <div className="entry-card__body">
        <span className="entry-card__name">{name}</span>
      </div>
    </>
  )

  // Sans lien (catégorie sans page détaillée) : un simple bloc
  return to
    ? <Link to={to} className={className}>{content}</Link>
    : <div className={className}>{content}</div>
}

export default EntryCard
