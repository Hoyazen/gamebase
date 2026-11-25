import { BurgerIcon, CloseIcon } from './icons.jsx'

// Bouton du menu mobile : ☰ quand le menu est fermé, ✕ quand il est ouvert.
// Props :
//   open     : le menu est-il ouvert ?
//   onToggle : fonction appelée au clic (c'est la Sidebar qui garde l'état ouvert/fermé)
// aria-expanded et aria-label indiquent l'état aux lecteurs d'écran.
function BurgerButton({ open, onToggle }) {
  return (
    <button
      type="button"
      className="icon-btn burger"
      aria-label={open ? 'Close menu' : 'Open menu'}
      aria-expanded={open}
      onClick={onToggle}
    >
      {open ? <CloseIcon /> : <BurgerIcon />}
    </button>
  )
}

export default BurgerButton
