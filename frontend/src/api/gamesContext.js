import { createContext, useContext } from 'react'

// Liste des jeux, chargée une seule fois par GamesProvider.
// Sans provider (test d'un composant seul) : "en chargement".
export const GamesContext = createContext({ data: null, error: null, loading: true })

// { data, error, loading }, comme useApiData
export function useGames() {
  return useContext(GamesContext)
}
