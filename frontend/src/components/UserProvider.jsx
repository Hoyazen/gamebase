import { useEffect, useState } from 'react'
import * as authApi from '../api/auth.js'
import { getJson } from '../api/client.js'
import { UserContext } from '../api/userContext.js'

// Sait qui est connecté et le fournit à tout le site (icône du compte, page du compte, plus tard
// les favoris). Même principe que GamesProvider : GET /api/me est appelé une seule fois, au chargement
// du site, puis la valeur est mise à jour par login et logout, sans rappeler l'API.
//
// Le front ne connaît jamais le token (cookie HttpOnly) : il sait seulement ce que /api/me renvoie.
// Masquer une page à un visiteur n'est qu'un confort : c'est le back qui refuse les appels (401).
function UserProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: true })

  useEffect(() => {
    const controller = new AbortController()
    getJson(authApi.ME_PATH, { signal: controller.signal })
      .then((user) => setState({ user, loading: false }))
      .catch(() => {
        // 401 = visiteur, ce n'est pas une erreur. Si le back est injoignable, le site reste
        // utilisable en visiteur : les pages de contenu n'ont pas besoin de compte.
        if (!controller.signal.aborted) setState({ user: null, loading: false })
      })
    return () => controller.abort()
  }, [])

  async function login(email, password) {
    const user = await authApi.login(email, password)
    setState({ user, loading: false })
    return user
  }

  // L'inscription ne connecte pas (le back ne pose pas de cookie) : user ne change pas
  function register(form) {
    return authApi.register(form)
  }

  async function logout() {
    await authApi.logout()
    setState({ user: null, loading: false })
  }

  // Compte supprimé : le back a effacé le cookie, le site repasse en visiteur
  async function deleteAccount(password) {
    await authApi.deleteAccount(password)
    setState({ user: null, loading: false })
  }

  const value = { user: state.user, loading: state.loading, login, register, logout, deleteAccount }
  return <UserContext value={value}>{children}</UserContext>
}

export default UserProvider
