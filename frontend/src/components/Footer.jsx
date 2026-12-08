import { Link } from 'react-router'
import { useGames } from '../api/gamesContext.js'
import { DISCORD_URL } from '../constants.js'
import { LOGO } from '../imageFiles.js'
import './Footer.css'

// Pied de page. About et Contact n'ont pas encore de page : du texte, pas des liens morts.
// La colonne Games vient du contexte ; sans réponse, elle reste vide (la page affiche déjà l'erreur).
function Footer() {
  const { data: games } = useGames()

  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <Link to="/" aria-label="Gamebase home" className="footer__logo">
            {/* logo 128 px, affiché en 30 × 27 */}
            <img src={LOGO} alt="" width="30" height="27" />
            <span>GAMEBASE</span>
          </Link>
          <p className="footer__tagline">Characters, stats, builds, guides and tier lists for every game.</p>
        </div>

        <div className="footer__columns">
          <div className="footer__column">
            <span className="footer__heading">Games</span>
            {/* Jeu à venir : texte grisé, pas de lien */}
            {games?.map((game) => game.comingSoon ? (
              <span key={game.slug} className="footer__muted">{game.name} · Soon</span>
            ) : (
              <Link key={game.slug} to={`/${game.slug}`}>{game.name}</Link>
            ))}
          </div>
          <div className="footer__column">
            <span className="footer__heading">Gamebase</span>
            <span>About</span>
            <span>Contact</span>
            {/* accessibles depuis toutes les pages (LCEN) */}
            <Link to="/terms">Terms</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/legal">Legal notice</Link>
          </div>
          <div className="footer__column">
            <span className="footer__heading">Community</span>
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">Discord</a>
            {/* ouvre directement l'onglet Sign up */}
            <Link to="/login?tab=signup">Create an account</Link>
          </div>
        </div>
      </div>

      <div className="footer__bottom">
        <span>© 2026 Gamebase - gamebase.me</span>
        <span>Fan-made. Not affiliated with any game publisher.</span>
      </div>
    </footer>
  )
}

export default Footer
