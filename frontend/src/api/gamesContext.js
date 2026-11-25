import { createContext, useContext } from 'react'

// Contexte React de la liste des jeux (GET /api/games).
// Un contexte permet à un composant de lire une valeur fournie plus haut dans l'arbre,
// sans la faire passer en prop par tous les composants intermédiaires.
// La valeur est fournie par GamesProvider (components/GamesProvider.jsx), placé autour de toutes les routes :
// la liste est donc chargée une seule fois pour tout le site.
//
// Valeur par défaut (sans GamesProvider au-dessus) : "en chargement", sans données.
// Elle évite une erreur si un composant est affiché seul, par exemple dans un test.
export const GamesContext = createContext({ data: null, error: null, loading: true })

// Hook à appeler dans un composant pour lire la liste : renvoie { data, error, loading },
// la même forme que useApiData. Le composant se réaffiche quand la valeur change (réponse de l'API).
export function useGames() {
  return useContext(GamesContext)
}
