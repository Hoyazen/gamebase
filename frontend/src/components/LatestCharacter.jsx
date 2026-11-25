import { Link } from 'react-router'
import { ELEMENT_LABELS, labelFor, ROLE_LABELS } from '../labels.js'
import RarityBadge from './RarityBadge.jsx'
import './LatestCharacter.css'

// Bloc "Latest character" de la page jeu : le personnage le plus récent, en grand.
// Props :
//   gameSlug  : "silver-palace", pour construire le lien vers la fiche
//   character : la fiche complète renvoyée par l'API dans latestCharacter (avec data, venu de MongoDB)
function LatestCharacter({ gameSlug, character }) {
  // data peut être vide si le détail MongoDB n'est pas encore rempli
  const data = character.data ?? {}
  // Image la plus grande disponible : full, sinon card, sinon l'icône
  const image = data.images?.full ?? data.images?.card ?? character.image
  // Description courte : pas encore dans les données, le paragraphe est caché tant qu'elle manque
  const description = data.description?.en

  return (
    <Link to={`/${gameSlug}/characters/${character.slug}`} className="latest card">
      <div className="latest__visual">
        {/* no-zoom : l'image est déjà agrandie (cadrage de la maquette), pas de zoom au survol */}
        {image && <img src={image} alt={character.name} className="latest__img no-zoom" />}
        <div className="latest__fade" aria-hidden="true" />
      </div>

      <div className="latest__body">
        <span className="eyebrow">New character</span>
        <span className="latest__name">{character.name}</span>
        <div className="latest__tags">
          {character.rarity && <RarityBadge rarity={character.rarity} />}
          {data.element && <span className="tag">{labelFor(ELEMENT_LABELS, data.element)}</span>}
          {data.role && <span className="tag">{labelFor(ROLE_LABELS, data.role)}</span>}
        </div>
        {description && <p className="latest__desc">{description}</p>}
        {/* span et pas bouton : tout le bloc est déjà un lien */}
        <span className="btn btn-accent latest__cta">View character sheet</span>
      </div>
    </Link>
  )
}

export default LatestCharacter
