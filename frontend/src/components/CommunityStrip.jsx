import { DISCORD_URL } from '../constants.js'
import { DiscordIcon } from './icons.jsx'
import './CommunityStrip.css'

// Bandeau "Play … with us." en bas des pages d'un jeu.
// Le lien de connexion de la maquette n'est pas affiché tant que son style n'est pas décidé.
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
