import { useEffect, useState } from 'react'
import * as authApi from '../api/auth.js'
import { getJson } from '../api/client.js'
import { UserContext } from '../api/userContext.js'

// Qui est connecté, pour tout le site : GET /api/me une seule fois, puis mis à jour par login/logout.
// Le front ne voit jamais le token ; masquer une page n'est qu'un confort, le back refuse les appels.
function UserProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: true })

  useEffect(() => {
    const controller = new AbortController()
    getJson(authApi.ME_PATH, { signal: controller.signal })
      .then((user) => setState({ user, loading: false }))
      .catch(() => {
        // 401 = visiteur. Back injoignable : on reste en visiteur, le contenu est public.
        if (!controller.signal.aborted) setState({ user: null, loading: false })
      })
    return () => controller.abort()
  }, [])

  async function login(email, password) {
    const user = await authApi.login(email, password)
    setState({ user, loading: false })
    return user
  }

  // l'inscription ne connecte pas
  function register(form) {
    return authApi.register(form)
  }

  async function logout() {
    await authApi.logout()
    setState({ user: null, loading: false })
  }

  // le back a effacé le cookie
  async function deleteAccount(password) {
    await authApi.deleteAccount(password)
    setState({ user: null, loading: false })
  }

  const value = { user: state.user, loading: state.loading, login, register, logout, deleteAccount }
  return <UserContext value={value}>{children}</UserContext>
}

export default UserProvider
