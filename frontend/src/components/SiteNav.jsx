import { Link, NavLink } from 'react-router'
import { BACKGROUND_THUMB_WIDTH, resizedImage } from '../imageFiles.js'
import { imageVariable } from '../imageStyle.js'
import './SiteNav.css'

// Contenu de la sidebar de l'accueil de Gamebase (maquette Main) :
// liens principaux, liste des jeux, puis la rubrique "Gamebase".
// Props :
//   games : la liste renvoyée par GET /api/games (slug, name, banner, comingSoon...)
function SiteNav({ games }) {
  // "02" dans la maquette : le nombre de jeux sur deux chiffres
  const count = String(games.length).padStart(2, '0')

  return (
    <>
      <nav aria-label="Main" className="site-nav">
        {/* end : "Home" n'est actif que sur / exactement, pas sur /silver-palace */}
        <NavLink to="/" end className="nav-link">Home</NavLink>
        {/* Link et pas NavLink : NavLink ignore l'ancre (#games), il marquerait ce lien actif
            sur l'accueil en même temps que "Home" */}
        <Link to="/#games" className="nav-link">
          <span>All games</span>
          {/* Espace : un lecteur d'écran lit "All games 02" et pas "All games02".
              Dans un conteneur flex, elle ne change rien à l'affichage. */}
          {' '}
          <span className="site-nav__count">{count}</span>
        </Link>
      </nav>

      <nav aria-label="Games" className="site-nav__group">
        <span className="site-nav__label">Games</span>
        {games.map((game) => {
          // Miniature : la bannière du jeu, passée au CSS par une variable.
          // Version de 128 px : la vignette est affichée en 34 px (l'original fait 1920 px).
          const thumbImage = resizedImage(game.banner, BACKGROUND_THUMB_WIDTH)
          const thumb = (
            <span className="site-nav__thumb" style={imageVariable('--thumb-image', thumbImage)} aria-hidden="true" />
          )

          // Jeu à venir : pas de page, donc pas de lien (l'API répond 404)
          if (game.comingSoon) {
            return (
              <div key={game.slug} className="site-nav__game site-nav__game--soon">
                {thumb}
                <span className="site-nav__name">{game.name}</span>
                <span className="site-nav__soon">Soon</span>
              </div>
            )
          }

          return (
            <NavLink key={game.slug} to={`/${game.slug}`} className="nav-link site-nav__game">
              {thumb}
              <span className="site-nav__name">{game.name}</span>
            </NavLink>
          )
        })}
      </nav>

      {/* "About" et "Contact" n'ont pas encore de page : du texte, pas des liens morts (comme le footer) */}
      <div className="site-nav__group">
        <span className="site-nav__label">Gamebase</span>
        <span className="site-nav__text">About</span>
        <span className="site-nav__text">Contact</span>
      </div>
    </>
  )
}

export default SiteNav
