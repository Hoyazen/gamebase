import { BurgerIcon, CloseIcon } from './icons.jsx'

// Bouton du menu mobile. L'état ouvert/fermé est gardé par la Sidebar.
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
