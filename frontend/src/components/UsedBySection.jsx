import DetailSection from './DetailSection.jsx'
import './UsedBySection.css'

// Section "Used by" d'une fiche. Il n'y a pas encore de lien entre les fiches et les personnages
// dans les données : la section affiche le message d'attente de la maquette.
// Props :
//   itemName : le nom de la fiche dans la phrase ("weapon", "epiphany", "set")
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
