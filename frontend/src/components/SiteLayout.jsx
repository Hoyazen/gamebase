import { Outlet } from 'react-router'
import { useGames } from '../api/gamesContext.js'
import AppShell from './AppShell.jsx'
import SiteNav from './SiteNav.jsx'

// Mise en page des pages de Gamebase qui ne sont pas celles d'un jeu : l'accueil (/), puis le login.
// Deuxième mise en page à côté de GameLayout : même AppShell, mais la sidebar liste les jeux.
// La liste vient du contexte (GamesProvider, chargée une fois pour tout le site),
// puis elle est donnée à la page avec <Outlet context={games} /> quand elle est arrivée.
function SiteLayout() {
  const { data: games, error, loading } = useGames()

  return (
    <AppShell sidebar={games && <SiteNav games={games} />}>
      {loading && <p className="status-message">Loading…</p>}
      {error && <p className="status-message">Could not load this page. Please try again later.</p>}
      {games && <Outlet context={games} />}
    </AppShell>
  )
}

export default SiteLayout
