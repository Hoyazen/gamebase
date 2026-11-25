import { Fragment } from 'react'
import { Link } from 'react-router'
import HeaderIcons from './HeaderIcons.jsx'
import './TopBar.css'

// Barre du haut de la colonne principale : fil d'Ariane et icônes (cachées sur mobile).
// Props :
//   crumbs : liste [{ label, to }]. Le dernier élément (la page affichée) n'a pas de "to".
function TopBar({ crumbs }) {
  return (
    <div className="topbar">
      <nav aria-label="Breadcrumb" className="topbar__crumbs">
        {crumbs.map((crumb, index) => (
          <Fragment key={crumb.label}>
            {index > 0 && <span className="topbar__separator" aria-hidden="true"> / </span>}
            {crumb.to ? (
              <Link to={crumb.to}>{crumb.label}</Link>
            ) : (
              <span className="topbar__current" aria-current="page">{crumb.label}</span>
            )}
          </Fragment>
        ))}
      </nav>
      <div className="topbar__icons">
        <HeaderIcons />
      </div>
    </div>
  )
}

export default TopBar
