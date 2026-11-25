import { Outlet } from 'react-router'
import { GAMES_PATH } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import AppShell from './AppShell.jsx'
import SiteNav from './SiteNav.jsx'

// Mise en page des pages de Gamebase qui ne sont pas celles d'un jeu : l'accueil (/), puis le login.
// Deuxième mise en page à côté de GameLayout : même AppShell, mais la sidebar liste les jeux.
// La liste est chargée une seule fois ici, puis donnée à la page avec <Outlet context={games} />.
function SiteLayout() {
  const { data: games, error, loading } = useApiData(GAMES_PATH)

  return (
    <AppShell sidebar={games && <SiteNav games={games} />}>
      {loading && <p className="status-message">Loading…</p>}
      {error && <p className="status-message">Could not load this page. Please try again later.</p>}
      {games && <Outlet context={games} />}
    </AppShell>
  )
}

export default SiteLayout
