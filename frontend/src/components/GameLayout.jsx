import { Suspense } from 'react'
import { Outlet, useParams } from 'react-router'
import { gamePath } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import NotFoundPage from '../pages/NotFoundPage.jsx'
import AppShell from './AppShell.jsx'
import GameNav from './GameNav.jsx'

// Mise en page des pages d'un jeu. Le jeu est chargé une fois ici et passé aux pages par l'Outlet.
function GameLayout() {
  const { game: gameSlug } = useParams()
  const { data: game, error, loading } = useApiData(gamePath(gameSlug))

  // jeu inconnu : 404 dans la même mise en page
  if (error?.status === 404) {
    return (
      <AppShell>
        <NotFoundPage />
      </AppShell>
    )
  }

  return (
    <AppShell sidebar={game && <GameNav game={game} />}>
      {/* place réservée : la page ne saute pas */}
      {loading && <p className="status-message loading-space">Loading…</p>}
      {error && <p className="status-message">Could not load this page. Please try again later.</p>}
      {/* même message pendant le téléchargement de la page (lazy) */}
      {game && (
        <Suspense fallback={<p className="status-message loading-space">Loading…</p>}>
          <Outlet context={game} />
        </Suspense>
      )}
    </AppShell>
  )
}

export default GameLayout
