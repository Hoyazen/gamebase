import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { useGames } from '../api/gamesContext.js'
import AppShell from './AppShell.jsx'
import SiteNav from './SiteNav.jsx'

// Mise en page hors d'un jeu (accueil, login, compte…) : la sidebar liste les jeux.
function SiteLayout() {
  const { data: games, error, loading } = useGames()

  return (
    <AppShell sidebar={games && <SiteNav games={games} />}>
      {/* place réservée : la page ne saute pas */}
      {loading && <p className="status-message loading-space">Loading…</p>}
      {error && <p className="status-message">Could not load this page. Please try again later.</p>}
      {/* même message pendant le téléchargement de la page (lazy) */}
      {games && (
        <Suspense fallback={<p className="status-message loading-space">Loading…</p>}>
          <Outlet context={games} />
        </Suspense>
      )}
    </AppShell>
  )
}

export default SiteLayout
