import './Tabs.css'

// Barre d'onglets (rôles ARIA tablist/tab). La page garde l'onglet choisi et affiche le contenu dans <TabPanel>.
// Clavier : un seul arrêt Tab, puis les flèches passent d'un onglet à l'autre en boucle.
function Tabs({ label, tabs, selected, onChange, idPrefix, fill = false }) {
  function handleKeyDown(event, index) {
    let next
    if (event.key === 'ArrowRight') {
      // après le dernier, retour au premier
      next = (index + 1) % tabs.length
    } else if (event.key === 'ArrowLeft') {
      // + tabs.length pour éviter un nombre négatif
      next = (index - 1 + tabs.length) % tabs.length
    } else {
      return
    }
    // pas de défilement horizontal
    event.preventDefault()
    const nextId = tabs[next].id
    onChange(nextId)
    // le focus suit l'onglet choisi
    document.getElementById(`${idPrefix}-tab-${nextId}`).focus()
  }

  return (
    <div role="tablist" aria-label={label} className={fill ? 'tabs tabs--fill' : 'tabs'}>
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${tab.id}`}
          aria-controls={`${idPrefix}-panel-${tab.id}`}
          aria-selected={tab.id === selected}
          // seul l'onglet choisi est atteint avec Tab
          tabIndex={tab.id === selected ? 0 : -1}
          className="tabs__tab"
          onClick={() => onChange(tab.id)}
          onKeyDown={(event) => handleKeyDown(event, index)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

// Contenu de l'onglet choisi, nommé par son onglet.
export function TabPanel({ idPrefix, id, children }) {
  return (
    <div
      role="tabpanel"
      id={`${idPrefix}-panel-${id}`}
      aria-labelledby={`${idPrefix}-tab-${id}`}
      className="tab-panel"
    >
      {children}
    </div>
  )
}

export default Tabs
