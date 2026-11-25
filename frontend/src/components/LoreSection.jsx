import DetailSection from './DetailSection.jsx'
import './LoreSection.css'

// Section "Lore" d'une fiche : le texte d'ambiance du jeu, en italique.
// Props :
//   text : le texte du lore (déjà dans la bonne langue)
function LoreSection({ text }) {
  return (
    <DetailSection id="lore" title="Lore">
      <div className="panel lore-section">
        <p className="lore-section__text">{text}</p>
      </div>
    </DetailSection>
  )
}

export default LoreSection
