import { createContext, useContext } from 'react'

// Contexte React de l'utilisateur connecté, sur le modèle de gamesContext.js.
// La valeur est fournie par UserProvider (components/UserProvider.jsx), placé dans App autour des routes.
//
// Forme de la valeur :
//   user    : { username, email, role, createdAt } si quelqu'un est connecté, null sinon
//   loading : vrai tant que GET /api/me n'a pas répondu (on ne sait pas encore)
//   login(email, password), register(form), logout(), deleteAccount(password) :
//   appellent l'API et mettent user à jour
//
// Valeur par défaut (sans UserProvider au-dessus) : un visiteur, sans chargement.
// Les tests des pages affichent AppRoutes sans UserProvider : ils voient donc un visiteur,
// sans appel supplémentaire à l'API.
function missingProvider() {
  return Promise.reject(new Error('UserProvider is missing'))
}

export const UserContext = createContext({
  user: null,
  loading: false,
  login: missingProvider,
  register: missingProvider,
  logout: missingProvider,
  deleteAccount: missingProvider,
})

// Hook à appeler dans un composant pour savoir qui est connecté
export function useUser() {
  return useContext(UserContext)
}
