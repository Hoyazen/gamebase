import { Link } from 'react-router'
import { DISCORD_URL } from '../constants.js'
import { DiscordIcon, UserIcon } from './icons.jsx'
import './HeaderIcons.css'

// Les trois boutons d'en-tête : Discord, compte, langue.
// Affichés dans la TopBar sur ordinateur, et dans l'en-tête de la Sidebar sur mobile (comme la maquette).
function HeaderIcons() {
  return (
    <>
      {/* Site externe : nouvel onglet. noopener noreferrer empêche la page ouverte d'accéder à la nôtre */}
      <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" aria-label="Join our Discord" className="icon-btn">
        <DiscordIcon />
      </a>
      <Link to="/login" aria-label="Account" className="icon-btn">
        <UserIcon />
      </Link>
      {/* Affichage seulement en V1 : le site n'existe qu'en anglais pour l'instant */}
      <button type="button" aria-label="Language: English" className="icon-btn lang-btn">
        EN
      </button>
    </>
  )
}

export default HeaderIcons
