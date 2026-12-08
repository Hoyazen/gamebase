import { Link, NavLink } from 'react-router'
import { buildGameLinks } from '../gameLinks.js'
import { BACKGROUND_IMAGE_WIDTH, resizedImage } from '../imageFiles.js'
import { imageVariable } from '../imageStyle.js'
import './GameNav.css'

// Sidebar d'un jeu : bannière, "All games", liens de la base.
function GameNav({ game }) {
  const links = [
    // actif seulement sur /silver-palace exactement
    { slug: 'home', name: 'Home', to: `/${game.slug}`, end: true },
    ...buildGameLinks(game),
  ]

  // Original sur ordinateur, 960 px sur mobile : les mêmes fichiers que le hero, déjà en cache
  const bannerStyle = {
    ...imageVariable('--banner-image', game.banner),
    ...imageVariable('--banner-image-small', resizedImage(game.banner, BACKGROUND_IMAGE_WIDTH)),
  }

  return (
    <>
      <Link to={`/${game.slug}`} aria-label={`${game.name} home`} className="game-nav__banner" style={bannerStyle}>
        {game.logo ? <img src={game.logo} alt={game.name} /> : <span className="game-nav__name">{game.name}</span>}
      </Link>
      <Link to="/" className="game-nav__all">All games</Link>

      <nav aria-label={game.name} className="game-nav">
        <span className="game-nav__label">Database</span>
        {/* aria-current="page" met le lien actif en orange */}
        {links.map((link) => (
          <NavLink key={link.slug} to={link.to} end={link.end} className="nav-link">
            {link.name}
          </NavLink>
        ))}
      </nav>
    </>
  )
}

export default GameNav
