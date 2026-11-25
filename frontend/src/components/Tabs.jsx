import './Tabs.css'

// Barre d'onglets (fiche personnage : Profile, Review, Build, Teams & Synergies).
// Le composant affiche seulement les boutons : la page garde l'onglet choisi dans son état
// et affiche le contenu dans un <TabPanel> (plus bas).
// Props :
//   label    : nom de la barre pour les lecteurs d'écran ("Character sections")
//   tabs     : liste de { id, label }, dans l'ordre d'affichage
//   selected : l'id de l'onglet choisi
//   onChange : appelée avec l'id de l'onglet cliqué
//   idPrefix : début des id HTML ("character"), pour relier chaque onglet à son contenu
//   fill     : true pour des onglets qui se partagent toute la largeur, en colonnes égales
//              (Log in / Sign up de la page de connexion) ; false par défaut (fiche personnage)
//
// Rôles ARIA tablist / tab / tabpanel : un lecteur d'écran annonce « onglet 2 sur 4, sélectionné »
// au lieu d'une simple liste de boutons.
//
// Clavier, comme le recommande le modèle ARIA des onglets (WAI-ARIA Authoring Practices) :
//   - Tab entre dans la barre sur l'onglet choisi, puis en sort vers le contenu (un seul arrêt) ;
//   - les flèches gauche / droite passent à l'onglet voisin et le choisissent,
//     en revenant au début après le dernier (et inversement).
function Tabs({ label, tabs, selected, onChange, idPrefix, fill = false }) {
  // Appelée à chaque touche pressée sur un onglet ; index = position de cet onglet
  function handleKeyDown(event, index) {
    let next
    if (event.key === 'ArrowRight') {
      // % (modulo) : après le dernier onglet (index 3), on revient au premier (index 0)
      next = (index + 1) % tabs.length
    } else if (event.key === 'ArrowLeft') {
      // + tabs.length évite un nombre négatif avant le modulo : avant le premier, on va au dernier
      next = (index - 1 + tabs.length) % tabs.length
    } else {
      // Autre touche (Entrée, Tab...) : comportement normal du navigateur
      return
    }
    // Empêche la page de défiler sur le côté avec la flèche
    event.preventDefault()
    const nextId = tabs[next].id
    onChange(nextId)
    // Le focus suit l'onglet choisi : les boutons existent déjà, on les retrouve par leur id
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
          // aria-controls : indique quel bloc de contenu cet onglet affiche
          aria-controls={`${idPrefix}-panel-${tab.id}`}
          aria-selected={tab.id === selected}
          // Seul l'onglet choisi reçoit le focus avec Tab (0) ; les autres (-1) s'atteignent aux flèches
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

// Contenu de l'onglet choisi. aria-labelledby lui donne le nom de son onglet ("Profile").
// Props : idPrefix (le même que Tabs), id (l'onglet affiché), children (le contenu)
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
