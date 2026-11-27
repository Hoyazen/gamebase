import { Link } from 'react-router'
import { useGames } from '../api/gamesContext.js'
import { DISCORD_URL } from '../constants.js'
import { LOGO } from '../imageFiles.js'
import './Footer.css'

// Pied de page commun, repris de la maquette.
// "About" et "Contact" n'ont pas encore de page : ils sont affichés comme du texte, pas comme des liens morts.
// Les pages légales (Terms, Privacy Policy, Legal notice) sont dans la colonne "Gamebase".
// La colonne "Games" vient de GET /api/games : un nouveau jeu en base y apparaît sans toucher au code.
// La liste est lue dans le contexte (GamesProvider) : c'est la même que celle de la sidebar de l'accueil,
// chargée une seule fois, y compris sur les pages d'un jeu. Pendant le chargement ou si l'API ne répond pas,
// la colonne n'a que son titre : le footer n'affiche pas de message d'erreur, la page le fait déjà.
function Footer() {
  const { data: games } = useGames()

  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <Link to="/" aria-label="Gamebase home" className="footer__logo">
            {/* Version réduite du logo (128 px), affichée en 30 × 27 px */}
            <img src={LOGO} alt="" width="30" height="27" />
            <span>GAMEBASE</span>
          </Link>
          <p className="footer__tagline">Characters, stats, builds, guides and tier lists for every game.</p>
        </div>

        <div className="footer__columns">
          <div className="footer__column">
            <span className="footer__heading">Games</span>
            {/* Même règle que la sidebar de l'accueil : un lien pour un jeu disponible,
                du texte grisé avec "Soon" pour un jeu à venir (sa page renvoie une 404) */}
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
            {/* Pages légales : les mentions légales doivent être accessibles depuis toutes les pages (LCEN) */}
            <Link to="/terms">Terms</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/legal">Legal notice</Link>
          </div>
          <div className="footer__column">
            <span className="footer__heading">Community</span>
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">Discord</a>
            {/* ?tab=signup : la page de connexion s'ouvre directement sur l'onglet Sign up */}
            <Link to="/login?tab=signup">Create an account</Link>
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
