import './FilterGroup.css'

// Boutons de filtre à choix unique. aria-pressed marque le bouton choisi.
// Avec une icône, seul le dessin s'affiche : aria-label et title donnent le nom.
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
            {/* le nom vient de aria-label */}
            {option.icon ? <img src={option.icon} alt="" className="filter-chip__icon" /> : option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default FilterGroup
