import { Navigate, useLocation } from 'react-router'
import { useUser } from '../api/userContext.js'
import NotFoundPage from '../pages/NotFoundPage.jsx'

// Page réservée aux connectés : <RequireAuth><AccountPage /></RequireAuth>.
// Un visiteur est envoyé sur /login, et l'adresse demandée est gardée dans state.from
// pour y revenir après la connexion.
//
// role (facultatif) : la page demande aussi ce rôle, par exemple <RequireAuth role="ADMIN">.
// Toute personne qui n'a pas ce rôle, visiteur compris, voit la page 404, et pas un message
// « accès refusé » ni la page de connexion : on ne révèle pas que la page existe.
//
// Ce n'est qu'un confort d'affichage : même sans ce composant, le back répondrait 401 ou 403.
function RequireAuth({ role, children }) {
  const { user, loading } = useUser()
  const location = useLocation()

  // On ne sait pas encore si quelqu'un est connecté : ne pas décider trop tôt
  if (loading) {
    return <p className="status-message loading-space">Loading…</p>
  }
  // Page qui demande un rôle : 404 pour tous ceux qui ne l'ont pas, connectés ou non
  if (role && user?.role !== role) {
    return <NotFoundPage />
  }
  if (!user) {
    // replace : le bouton "Retour" ne ramène pas sur la page qui vient de rediriger
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return children
}

export default RequireAuth
