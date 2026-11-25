import { Link } from 'react-router'
import { imageVariable } from '../imageStyle.js'
import './GameCard.css'

// Carte d'un jeu sur l'accueil de Gamebase (section "Games" de la maquette Main).
// Props :
//   game : un jeu de GET /api/games (slug, name, logo, banner, tagline, comingSoon)
// Deux versions :
//   - jeu disponible : un lien vers sa page, badge orange "Live", bannière qui s'éclaire au survol ;
//   - jeu à venir : un simple bloc (pas de page), badge "Coming soon", bannière en noir et blanc.
function GameCard({ game }) {
  const background = (
    <div className="game-card__bg" style={imageVariable('--card-image', game.banner)} aria-hidden="true" />
  )
  // Sans logo, le nom du jeu est écrit en texte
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
          {/* Même texte pour tous les jeux à venir : écrit ici, pas en base (décision de la page 8) */}
          <span className="game-card__tagline">Database in preparation</span>
        </div>
      </div>
    )
  }

  return (
    // "card" (global.css) : bordure plus claire au survol, comme les autres cartes du site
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
