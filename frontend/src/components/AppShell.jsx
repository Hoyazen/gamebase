import Footer from './Footer.jsx'
import Sidebar from './Sidebar.jsx'

// Structure commune : sidebar à gauche, colonne principale et footer à droite.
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
