import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router'
import { useUser } from '../api/userContext.js'
import PageHero from '../components/PageHero.jsx'
import StatGrid from '../components/StatGrid.jsx'
import TopBar from '../components/TopBar.jsx'
import { formatDate } from '../text.js'
import './AccountPage.css'

// Page du compte (/account), réservée aux connectés (RequireAuth dans App.jsx).
// Pas de maquette : elle reprend l'en-tête des pages de liste (PageHero) et les cases de StatGrid.
// Version de l'étape 3b : qui est connecté et la déconnexion. Changer de mot de passe, supprimer
// son compte et le lien vers les favoris arrivent en 3c et 3d.
function AccountPage() {
  const games = useOutletContext()
  const { user, logout } = useUser()
  const navigate = useNavigate()
  const [error, setError] = useState(null)

  const firstLiveGame = games.find((game) => !game.comingSoon)

  async function handleLogout() {
    setError(null)
    try {
      await logout()
      // Retour à l'accueil. replace : "Retour" ne ramène pas sur une page réservée.
      navigate('/', { replace: true })
    } catch {
      // Le back n'a pas répondu : le cookie est peut-être encore là, on ne fait pas croire le contraire
      setError('Could not log out. Please try again.')
    }
  }

  return (
    <>
      <title>Gamebase – My account</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: 'My account' }]} />
      <PageHero eyebrow="Gamebase" title="My account" banner={firstLiveGame?.banner} />

      <div className="page-content page-content--compact account">
        <section className="section" aria-label="Account details">
          <StatGrid fluid stats={[
            { stat: 'Username', value: user.username },
            { stat: 'Email', value: user.email },
            { stat: 'Member since', value: formatDate(user.createdAt) },
          ]} />
          <div>
            <button type="button" className="btn btn-ghost account__logout" onClick={handleLogout}>Log out</button>
            {error && <p className="account__error" role="alert">{error}</p>}
          </div>
        </section>
      </div>
    </>
  )
}

export default AccountPage
