import './TagBadge.css'

// Badge d'une fiche, avec icône facultative ("Saviour", "Lv. 70").
function TagBadge({ label, icon }) {
  return (
    <span className={icon ? 'tag-badge' : 'tag-badge tag-badge--text'}>
      {/* le texte est déjà à côté */}
      {icon && <img src={icon} alt="" className="tag-badge__icon" />}
      {label}
    </span>
  )
}

export default TagBadge
