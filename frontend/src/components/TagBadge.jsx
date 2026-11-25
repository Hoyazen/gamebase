import './TagBadge.css'

// Badge avec une petite icône ("Saviour", plus tard "Ignis", "Striker DPS" sur les fiches).
// Props :
//   label : le texte affiché
//   icon  : chemin de l'icône (facultatif)
function TagBadge({ label, icon }) {
  return (
    <span className="tag-badge">
      {/* alt vide : l'icône illustre le texte, qui est déjà écrit à côté */}
      {icon && <img src={icon} alt="" className="tag-badge__icon" />}
      {label}
    </span>
  )
}

export default TagBadge
