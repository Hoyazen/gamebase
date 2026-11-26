import { Suspense } from 'react'
import { Outlet, useParams } from 'react-router'
import { gamePath } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import NotFoundPage from '../pages/NotFoundPage.jsx'
import AppShell from './AppShell.jsx'
import GameNav from './GameNav.jsx'

// Mise en page de toutes les pages d'un jeu (/silver-palace, /silver-palace/weapons, ...).
// Le jeu est chargé une seule fois ici, puis donné à la page affichée avec <Outlet context={game} />.
// La page le récupère avec useOutletContext() : pas besoin de le recharger à chaque page du jeu.
function GameLayout() {
  // :game dans la route -> "silver-palace"
  const { game: gameSlug } = useParams()
  // data: game -> la donnée chargée s'appelle "game" dans ce composant
  const { data: game, error, loading } = useApiData(gamePath(gameSlug))

  // Jeu inconnu (l'API répond 404) : page 404 dans la même mise en page
  if (error?.status === 404) {
    return (
      <AppShell>
        <NotFoundPage />
      </AppShell>
    )
  }

  return (
    <AppShell sidebar={game && <GameNav game={game} />}>
      {/* loading-space : la place est réservée pendant le chargement, la page ne saute pas (global.css) */}
      {loading && <p className="status-message loading-space">Loading…</p>}
      {error && <p className="status-message">Could not load this page. Please try again later.</p>}
      {/* Suspense : pendant le téléchargement du fichier de la page (React.lazy, voir App.jsx),
          le même message de chargement, avec la place réservée */}
      {game && (
        <Suspense fallback={<p className="status-message loading-space">Loading…</p>}>
          <Outlet context={game} />
        </Suspense>
      )}
    </AppShell>
  )
}

export default GameLayout
