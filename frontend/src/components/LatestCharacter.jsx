import { Link } from 'react-router'
import { fullImageSrcSet } from '../imageFiles.js'
import { ELEMENT_LABELS, labelFor, ROLE_LABELS } from '../labels.js'
import RarityBadge from './RarityBadge.jsx'
import './LatestCharacter.css'

// Bloc "Latest character" de la page jeu.
function LatestCharacter({ gameSlug, character }) {
  // vide si le détail Mongo n'est pas encore rempli
  const data = character.data ?? {}
  // la plus grande image disponible
  const image = data.images?.full ?? data.images?.card ?? character.image
  // versions réduites seulement pour _full
  const srcSet = data.images?.full ? fullImageSrcSet(data.images.full) : undefined
  // pas encore dans les données : caché tant qu'elle manque
  const description = data.description?.en

  return (
    <Link to={`/${gameSlug}/characters/${character.slug}`} className="latest card">
      <div className="latest__visual">
        {/* no-zoom : déjà agrandie par le cadrage */}
        {/* sizes : moitié de la zone de contenu, × 1.9 à cause du scale CSS (sinon l'image est floue).
            Sur téléphone, on garde volontairement la petite version. */}
        {image && (
          <img
            src={image}
            srcSet={srcSet}
            sizes={srcSet && '(max-width: 911px) 100vw, calc((50vw - 156px) * 1.9)'}
            alt={character.name}
            className="latest__img no-zoom"
          />
        )}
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
        {/* span : tout le bloc est déjà un lien */}
        <span className="btn btn-accent latest__cta">View character sheet</span>
      </div>
    </Link>
  )
}

export default LatestCharacter
