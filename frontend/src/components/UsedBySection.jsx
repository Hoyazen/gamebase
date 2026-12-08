import DetailSection from './DetailSection.jsx'
import './UsedBySection.css'

// Pas encore de lien fiche -> personnages dans les données : message d'attente de la maquette.
function UsedBySection({ itemName }) {
  return (
    <DetailSection id="used-by" title="Used by">
      <div className="panel used-by-section">
        {`Characters that use this ${itemName} will be listed here soon.`}
      </div>
    </DetailSection>
  )
}

export default UsedBySection
