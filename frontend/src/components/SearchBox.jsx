import { CloseIcon, SearchIcon } from './icons.jsx'
import './SearchBox.css'

// Champ de recherche avec une loupe et une croix pour l'effacer.
// Props :
//   label       : texte lu par les lecteurs d'écran ("Search a weapon")
//   placeholder : texte affiché dans le champ vide ("Search a weapon…")
//   value       : le texte tapé (c'est la page qui le garde dans son état)
//   onChange    : fonction appelée avec le nouveau texte
function SearchBox({ label, placeholder, value, onChange }) {
  return (
    // <label> autour du champ : cliquer n'importe où dans le cadre place le curseur dans le champ
    <label className="search-box">
      <SearchIcon />
      <span className="visually-hidden">{label}</span>
      <input
        type="search"
        className="search-box__input"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {/* La croix n'apparaît que lorsqu'il y a du texte */}
      {value && (
        <button type="button" className="icon-btn search-box__clear" aria-label="Clear search" onClick={() => onChange('')}>
          <CloseIcon size={18} />
        </button>
      )}
    </label>
  )
}

export default SearchBox
