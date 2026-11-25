import { Link } from 'react-router'
import { DISCORD_URL } from '../constants.js'
import './Footer.css'

// Pied de page commun, repris de la maquette.
// "About" et "Contact" n'ont pas encore de page : ils sont affichés comme du texte, pas comme des liens morts.
function Footer() {
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <Link to="/" aria-label="Gamebase home" className="footer__logo">
            <img src="/images/gamebase/logo.webp" alt="" />
            <span>GAMEBASE</span>
          </Link>
          <p className="footer__tagline">Characters, stats, builds, guides and tier lists for every game.</p>
        </div>

        <div className="footer__columns">
          <div className="footer__column">
            <span className="footer__heading">Games</span>
            <Link to="/silver-palace">Silver Palace</Link>
            <span className="footer__muted">Genshin Impact · Soon</span>
          </div>
          <div className="footer__column">
            <span className="footer__heading">Gamebase</span>
            <span>About</span>
            <span>Contact</span>
          </div>
          <div className="footer__column">
            <span className="footer__heading">Community</span>
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">Discord</a>
            <Link to="/login">Create an account</Link>
          </div>
        </div>
      </div>

      <div className="footer__bottom">
        <span>© 2026 Gamebase — gamebase.me</span>
        <span>Fan-made. Not affiliated with any game publisher.</span>
      </div>
    </footer>
  )
}

export default Footer
