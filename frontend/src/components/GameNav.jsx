import { Link, NavLink } from 'react-router'
import { buildGameLinks } from '../gameLinks.js'
import { BACKGROUND_IMAGE_WIDTH, resizedImage } from '../imageFiles.js'
import { imageVariable } from '../imageStyle.js'
import './GameNav.css'

// Contenu de la sidebar d'un jeu : bannière avec le logo, lien "All games", liens "Database".
// Props :
//   game : le jeu renvoyé par GET /api/games/{game} (slug, name, logo, banner, categories)
function GameNav({ game }) {
  const links = [
    // end : "Home" n'est actif que sur /silver-palace exactement, pas sur ses sous-pages
    { slug: 'home', name: 'Home', to: `/${game.slug}`, end: true },
    ...buildGameLinks(game),
  ]

  // La bannière est passée au CSS par deux variables (le dégradé sombre reste défini dans GameNav.css) :
  //   --banner-image       : l'original, sur ordinateur. C'est le même fichier que le fond du hero
  //                          sur grand écran : il n'est téléchargé qu'une fois pour les deux ;
  //   --banner-image-small : la version de 960 px, sur mobile (menu burger ouvert). C'est la version
  //                          déjà chargée par le hero sur téléphone : le navigateur la reprend de son cache.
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
        {/* NavLink ajoute aria-current="page" au lien de la page affichée : le CSS le met en orange */}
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
