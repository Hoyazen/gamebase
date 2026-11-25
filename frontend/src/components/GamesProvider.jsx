import { GAMES_PATH } from '../api/games.js'
import { GamesContext } from '../api/gamesContext.js'
import { useApiData } from '../api/useApiData.js'

// Charge la liste des jeux une seule fois et la fournit à tous les composants placés à l'intérieur
// (SiteLayout pour la sidebar de l'accueil, Footer pour sa colonne "Games"), qui la lisent avec useGames().
// Il est placé autour des routes : il ne disparaît pas quand on change de page,
// même en passant de l'accueil (SiteLayout) à la page d'un jeu (GameLayout), donc l'appel n'est pas refait.
function GamesProvider({ children }) {
  const games = useApiData(GAMES_PATH)

  // Depuis React 19, le contexte s'utilise directement comme composant (avant : <GamesContext.Provider>)
  return <GamesContext value={games}>{children}</GamesContext>
}

export default GamesProvider
