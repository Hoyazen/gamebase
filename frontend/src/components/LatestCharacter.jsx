import { Link } from 'react-router'
import { fullImageSrcSet } from '../imageFiles.js'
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
  // Versions réduites (640w, 1024w) : elles n'existent que pour l'image _full
  const srcSet = data.images?.full ? fullImageSrcSet(data.images.full) : undefined
  // Description courte : pas encore dans les données, le paragraphe est caché tant qu'elle manque
  const description = data.description?.en

  return (
    <Link to={`/${gameSlug}/characters/${character.slug}`} className="latest card">
      <div className="latest__visual">
        {/* no-zoom : l'image est déjà agrandie (cadrage de la maquette), pas de zoom au survol */}
        {/* sizes : la largeur affichée de l'image. Jusqu'à 911px, le bloc est sur une seule colonne
            (au plus toute la largeur de l'écran). Au-delà, il fait la moitié de la zone de contenu :
            l'écran moins la sidebar (232px) et le padding (2 × 40px), divisé par 2.
            × 1.9 sur ordinateur : le CSS agrandit l'image 1,9 fois (transform: scale(1.9), cadrage
            de la maquette), et sizes doit donner la largeur réellement dessinée, sinon le navigateur
            choisit un fichier trop petit et l'image est floue. Les téléphones gardent la petite
            version (choix assumé : moins de données sur mobile). */}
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
        {/* span et pas bouton : tout le bloc est déjà un lien */}
        <span className="btn btn-accent latest__cta">View character sheet</span>
      </div>
    </Link>
  )
}

export default LatestCharacter
