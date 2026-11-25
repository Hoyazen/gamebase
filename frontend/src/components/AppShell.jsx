import Footer from './Footer.jsx'
import Sidebar from './Sidebar.jsx'

// Structure commune à toutes les pages : sidebar à gauche, colonne principale à droite,
// footer en bas de la colonne principale.
// Props :
//   sidebar  : contenu de la sidebar sous son en-tête (GameNav pour un jeu, rien pendant le chargement)
//   children : contenu de la colonne principale (top bar et page)
function AppShell({ sidebar, children }) {
  return (
    <div className="app-shell">
      <Sidebar>{sidebar}</Sidebar>
      <main className="app-main">
        {children}
        <Footer />
      </main>
    </div>
  )
}

export default AppShell
