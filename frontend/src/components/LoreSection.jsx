import DetailSection from './DetailSection.jsx'
import './LoreSection.css'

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
