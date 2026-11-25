import './FilterGroup.css'

// Groupe de boutons de filtre à choix unique ("Rarity : All 5★ 4★ 3★").
// Props :
//   label    : nom du groupe ("Rarity"), affiché et lu par les lecteurs d'écran
//   options  : liste [{ value, label, icon }] ; icon est facultatif
//   value    : la valeur sélectionnée (c'est la page qui la garde dans son état)
//   onChange : fonction appelée avec la valeur du bouton cliqué
// aria-pressed indique aux lecteurs d'écran quel bouton est sélectionné ; le CSS s'en sert aussi.
//
// Option avec icône (éléments, rôles des personnages) : le bouton n'affiche que l'image.
// aria-label donne son nom aux lecteurs d'écran, title l'affiche au survol de la souris.
function FilterGroup({ label, options, value, onChange }) {
  return (
    <div className="filter-group">
      <span className="filter-group__label">{label}</span>
      <div role="group" aria-label={label} className="filter-group__options">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={option.icon ? 'filter-chip filter-chip--icon' : 'filter-chip'}
            aria-pressed={option.value === value}
            aria-label={option.icon ? option.label : undefined}
            title={option.icon ? option.label : undefined}
            onClick={() => onChange(option.value)}
          >
            {/* alt vide : le nom du bouton est déjà donné par aria-label */}
            {option.icon ? <img src={option.icon} alt="" className="filter-chip__icon" /> : option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default FilterGroup
