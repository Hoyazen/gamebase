import { useState } from 'react'
import { Link } from 'react-router'
import { LOGO } from '../imageFiles.js'
import BurgerButton from './BurgerButton.jsx'
import HeaderIcons from './HeaderIcons.jsx'
import './Sidebar.css'

// Barre de gauche. open : menu plein écran ouvert sur mobile (< 792px).
function Sidebar({ children }) {
  const [open, setOpen] = useState(false)

  // Un clic sur un lien referme le menu mobile
  function closeWhenLinkClicked(event) {
    if (event.target.closest('a')) setOpen(false)
  }

  return (
    <aside className={open ? 'sidebar sidebar--open' : 'sidebar'} onClick={closeWhenLinkClicked}>
      <div className="sidebar__head">
        <Link to="/" aria-label="Gamebase home" className="sidebar__logo">
          {/* logo 128 px, affiché en 30 × 27 */}
          <img src={LOGO} alt="" width="30" height="27" />
          <span className="sidebar__wordmark">GAMEBASE</span>
        </Link>
        {/* visibles seulement sur mobile */}
        <div className="sidebar__icons">
          <HeaderIcons />
          <BurgerButton open={open} onToggle={() => setOpen(!open)} />
        </div>
      </div>
      <div className="sidebar__content">{children}</div>
    </aside>
  )
}

export default Sidebar
