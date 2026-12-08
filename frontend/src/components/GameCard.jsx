import { Link } from 'react-router'
import { BACKGROUND_IMAGE_WIDTH, resizedImage } from '../imageFiles.js'
import { imageVariable } from '../imageStyle.js'
import './GameCard.css'

// Carte d'un jeu sur l'accueil : lien et badge "Live", ou bloc grisé "Coming soon".
function GameCard({ game }) {
  // Original sur ordinateur, 960 px sur mobile : les mêmes fichiers que le hero, déjà en cache
  const backgroundStyle = {
    ...imageVariable('--card-image', game.banner),
    ...imageVariable('--card-image-small', resizedImage(game.banner, BACKGROUND_IMAGE_WIDTH)),
  }
  const background = <div className="game-card__bg" style={backgroundStyle} aria-hidden="true" />
  // sans logo, le nom en texte
  const logo = game.logo
    ? <img className="game-card__logo no-zoom" src={game.logo} alt={game.name} />
    : <span className="game-card__name">{game.name}</span>

  if (game.comingSoon) {
    return (
      <div className="game-card game-card--soon">
        {background}
        <span className="game-card__badge game-card__badge--soon">Coming soon</span>
        <div className="game-card__info">
          {logo}
          {/* même texte pour tous les jeux à venir */}
          <span className="game-card__tagline">Database in preparation</span>
        </div>
      </div>
    )
  }

  return (
    <Link to={`/${game.slug}`} className="game-card game-card--live card">
      {background}
      <span className="game-card__badge">Live</span>
      <div className="game-card__bottom">
        <div className="game-card__info">
          {logo}
          {game.tagline && <span className="game-card__tagline">{game.tagline}</span>}
        </div>
        <span className="game-card__action">Open database</span>
      </div>
    </Link>
  )
}

export default GameCard
