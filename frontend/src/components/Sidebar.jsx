import { useState } from 'react'
import { Link } from 'react-router'
import { LOGO } from '../imageFiles.js'
import BurgerButton from './BurgerButton.jsx'
import HeaderIcons from './HeaderIcons.jsx'
import './Sidebar.css'

// Barre de gauche, commune à toutes les pages.
// Props :
//   children : le contenu sous l'en-tête (GameNav pour un jeu, la liste des jeux pour l'accueil)
// État :
//   open : menu ouvert sur mobile (< 792px). Sur ordinateur, le contenu est toujours visible.
function Sidebar({ children }) {
  const [open, setOpen] = useState(false)

  // Un clic sur n'importe quel lien de la sidebar referme le menu mobile :
  // sinon, après avoir choisi une page, le menu plein écran resterait ouvert par-dessus.
  function closeWhenLinkClicked(event) {
    if (event.target.closest('a')) setOpen(false)
  }

  return (
    <aside className={open ? 'sidebar sidebar--open' : 'sidebar'} onClick={closeWhenLinkClicked}>
      <div className="sidebar__head">
        <Link to="/" aria-label="Gamebase home" className="sidebar__logo">
          {/* Version réduite du logo (128 px), affichée en 30 × 27 px */}
          <img src={LOGO} alt="" width="30" height="27" />
          <span className="sidebar__wordmark">GAMEBASE</span>
        </Link>
        {/* Icônes et burger : visibles seulement sur mobile (voir Sidebar.css) */}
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
