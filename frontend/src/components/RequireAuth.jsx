import { Navigate, useLocation } from 'react-router'
import { useUser } from '../api/userContext.js'
import NotFoundPage from '../pages/NotFoundPage.jsx'

// Page réservée aux connectés : un visiteur va sur /login (et revient ensuite).
// Avec role, les autres voient la 404 pour ne pas révéler la page. Le vrai contrôle est fait par le back.
function RequireAuth({ role, children }) {
  const { user, loading } = useUser()
  const location = useLocation()

  // on ne sait pas encore qui est connecté
  if (loading) {
    return <p className="status-message loading-space">Loading…</p>
  }
  if (role && user?.role !== role) {
    return <NotFoundPage />
  }
  if (!user) {
    // replace : "Retour" ne revient pas sur la redirection
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return children
}

export default RequireAuth
