import { Link } from 'react-router'
import { useUser } from '../api/userContext.js'
import { DISCORD_URL } from '../constants.js'
import { DiscordIcon, UserIcon } from './icons.jsx'
import './HeaderIcons.css'

// Discord, compte, langue : dans la TopBar sur ordinateur, dans la Sidebar sur mobile.
function HeaderIcons() {
  const { user } = useUser()

  return (
    <>
      {/* noopener noreferrer : la page ouverte n'accède pas à la nôtre */}
      <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" aria-label="Join our Discord" className="icon-btn">
        <DiscordIcon />
      </a>
      {/* Connecté : icône orange vers le compte, avec le pseudo dans le nom du lien */}
      {user ? (
        <Link to="/account" aria-label={`My account (${user.username})`} title={user.username}
          className="icon-btn icon-btn--signed-in">
          <UserIcon />
        </Link>
      ) : (
        <Link to="/login" aria-label="Account" className="icon-btn">
          <UserIcon />
        </Link>
      )}
      {/* affichage seulement, le site n'est qu'en anglais pour l'instant */}
      <button type="button" aria-label="Language: English" className="icon-btn lang-btn">
        EN
      </button>
    </>
  )
}

export default HeaderIcons
