import { Link } from 'react-router'
import EntryImage from './EntryImage.jsx'
import './EntryTile.css'

// Carte horizontale d'une fiche (listes Artefacts et Catalysts) : image à gauche, nom et
// courte description à droite. Maquettes SilverPalaceArtefacts et SilverPalaceCatalysts.
// Props :
//   to      : lien vers la fiche, facultatif. Sans lien (catalysts, qui n'ont pas de page détaillée),
//             la carte est un simple bloc : pas de survol, et on ne propose pas une page qui n'existe pas.
//   name    : le nom affiché
//   image   : chemin de l'image (l'image par défaut est affichée s'il manque)
//   summary : courte description, facultative (sans texte, la ligne n'est pas affichée)
function EntryTile({ to, name, image, summary }) {
  // La classe "card" (survol, dans global.css) seulement si la carte est cliquable
  const className = to ? 'entry-tile card' : 'entry-tile'

  const content = (
    <>
      <div className="entry-tile__media">
        {/* alt vide : le nom est déjà écrit à côté de l'image */}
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
