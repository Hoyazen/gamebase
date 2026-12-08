import { Link, NavLink } from 'react-router'
import { BACKGROUND_THUMB_WIDTH, resizedImage } from '../imageFiles.js'
import { imageVariable } from '../imageStyle.js'
import './SiteNav.css'

// Sidebar de l'accueil : liens principaux, jeux, rubrique Gamebase.
function SiteNav({ games }) {
  // sur deux chiffres, comme la maquette
  const count = String(games.length).padStart(2, '0')

  return (
    <>
      <nav aria-label="Main" className="site-nav">
        {/* actif seulement sur / exactement */}
        <NavLink to="/" end className="nav-link">Home</NavLink>
        {/* Link : NavLink ignore l'ancre et le marquerait actif avec Home */}
        <Link to="/#games" className="nav-link">
          <span>All games</span>
          {/* espace pour que le lecteur d'écran lise "All games 02" */}
          {' '}
          <span className="site-nav__count">{count}</span>
        </Link>
      </nav>

      <nav aria-label="Games" className="site-nav__group">
        <span className="site-nav__label">Games</span>
        {games.map((game) => {
          // vignette affichée en 34 px : la version 128 px suffit
          const thumbImage = resizedImage(game.banner, BACKGROUND_THUMB_WIDTH)
          const thumb = (
            <span className="site-nav__thumb" style={imageVariable('--thumb-image', thumbImage)} aria-hidden="true" />
          )

          // jeu à venir : pas de lien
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

      {/* pas encore de page : du texte, pas des liens morts */}
      <div className="site-nav__group">
        <span className="site-nav__label">Gamebase</span>
        <span className="site-nav__text">About</span>
        <span className="site-nav__text">Contact</span>
      </div>
    </>
  )
}

export default SiteNav
