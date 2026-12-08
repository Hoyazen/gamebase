import { Link } from 'react-router'
import EntryImage from './EntryImage.jsx'
import './EntryTile.css'

// Carte horizontale (artefacts, catalysts). Sans to, simple bloc : pas de lien vers une page qui n'existe pas.
function EntryTile({ to, name, image, summary }) {
  // survol seulement si la carte est cliquable
  const className = to ? 'entry-tile card' : 'entry-tile'

  const content = (
    <>
      <div className="entry-tile__media">
        {/* alt vide : le nom est écrit à côté */}
        <EntryImage src={image} className="entry-tile__img" />
      </div>
      <div className="entry-tile__body">
        <span className="entry-tile__name">{name}</span>
        {summary && <span className="entry-tile__summary">{summary}</span>}
      </div>
    </>
  )

  return to
    ? <Link to={to} className={className}>{content}</Link>
    : <div className={className}>{content}</div>
}

export default EntryTile
