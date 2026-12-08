import { createContext, useContext } from 'react'

// Utilisateur connecté, fourni par UserProvider : { user, loading, login, register, logout, deleteAccount }.
// Sans provider : un visiteur (cas des tests des pages).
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

export function useUser() {
  return useContext(UserContext)
}
