import { GAMES_PATH } from '../api/games.js'
import { GamesContext } from '../api/gamesContext.js'
import { useApiData } from '../api/useApiData.js'

// Charge la liste des jeux une seule fois pour tout le site (il ne disparaît pas en changeant de page).
function GamesProvider({ children }) {
  const games = useApiData(GAMES_PATH)

  // React 19 : le contexte s'utilise directement comme composant
  return <GamesContext value={games}>{children}</GamesContext>
}

export default GamesProvider
