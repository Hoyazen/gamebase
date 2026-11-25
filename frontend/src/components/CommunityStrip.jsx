import { DISCORD_URL } from '../constants.js'
import { DiscordIcon } from './icons.jsx'
import './CommunityStrip.css'

// Bandeau "Play Silver Palace with us." en bas des pages d'un jeu.
// Props :
//   gameName : le nom du jeu affiché dans le titre
// La maquette contient un lien vide vers la connexion avant le bouton Discord : il n'est pas affiché
// tant que son apparence n'est pas décidée (voir docs/journal.md).
function CommunityStrip({ gameName }) {
  return (
    <section className="community">
      <div className="community__text">
        <span className="community__title">
          Play {gameName} with us<span className="community__dot">.</span>
        </span>
        <span className="community__subtitle">Create an account or join the Discord to share teams and tips.</span>
      </div>
      <div className="community__actions">
        <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="btn btn-discord">
          <DiscordIcon /> Discord
        </a>
      </div>
    </section>
  )
}

export default CommunityStrip
