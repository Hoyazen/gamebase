import './FilterGroup.css'

// Groupe de boutons de filtre à choix unique ("Rarity : All 5★ 4★ 3★").
// Props :
//   label    : nom du groupe ("Rarity"), affiché et lu par les lecteurs d'écran
//   options  : liste [{ value, label }]
//   value    : la valeur sélectionnée (c'est la page qui la garde dans son état)
//   onChange : fonction appelée avec la valeur du bouton cliqué
// aria-pressed indique aux lecteurs d'écran quel bouton est sélectionné ; le CSS s'en sert aussi.
function FilterGroup({ label, options, value, onChange }) {
  return (
    <div className="filter-group">
      <span className="filter-group__label">{label}</span>
      <div role="group" aria-label={label} className="filter-group__options">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className="filter-chip"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default FilterGroup
