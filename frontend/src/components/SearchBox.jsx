import { CloseIcon, SearchIcon } from './icons.jsx'
import './SearchBox.css'

// Champ de recherche avec une croix pour l'effacer.
function SearchBox({ label, placeholder, value, onChange }) {
  return (
    // cliquer n'importe où dans le cadre place le curseur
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
      {value && (
        <button type="button" className="icon-btn search-box__clear" aria-label="Clear search" onClick={() => onChange('')}>
          <CloseIcon size={18} />
        </button>
      )}
    </label>
  )
}

export default SearchBox
