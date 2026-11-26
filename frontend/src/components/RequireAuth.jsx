import { Navigate, useLocation } from 'react-router'
import { useUser } from '../api/userContext.js'

// Page réservée aux connectés : <RequireAuth><AccountPage /></RequireAuth>.
// Un visiteur est envoyé sur /login, et l'adresse demandée est gardée dans state.from
// pour y revenir après la connexion.
// Ce n'est qu'un confort d'affichage : même sans ce composant, le back répondrait 401.
function RequireAuth({ children }) {
  const { user, loading } = useUser()
  const location = useLocation()

  // On ne sait pas encore si quelqu'un est connecté : ne pas rediriger trop tôt
  if (loading) {
    return <p className="status-message loading-space">Loading…</p>
  }
  if (!user) {
    // replace : le bouton "Retour" ne ramène pas sur la page qui vient de rediriger
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return children
}

export default RequireAuth
