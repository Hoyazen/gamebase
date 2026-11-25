import './TagBadge.css'

// Badge d'une fiche, avec ou sans petite icône ("Saviour", "Lv. 70", "4 pieces").
// Props :
//   label : le texte affiché
//   icon  : chemin de l'icône (facultatif)
function TagBadge({ label, icon }) {
  // Sans icône, le badge a une marge égale des deux côtés (classe tag-badge--text)
  return (
    <span className={icon ? 'tag-badge' : 'tag-badge tag-badge--text'}>
      {/* alt vide : l'icône illustre le texte, qui est déjà écrit à côté */}
      {icon && <img src={icon} alt="" className="tag-badge__icon" />}
      {label}
    </span>
  )
}

export default TagBadge
