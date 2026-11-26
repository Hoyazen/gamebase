import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { addFavorite, favoritePath, removeFavorite } from '../api/favorites.js'
import { useApiData } from '../api/useApiData.js'
import { useUser } from '../api/userContext.js'
import { StarIcon } from './icons.jsx'
import './TagBadge.css'
import './FavoriteButton.css'

// Bouton « Favorite » sous le titre d'une fiche (pas dans la maquette : style des badges TagBadge).
// C'est un bouton à bascule : aria-pressed dit s'il est enfoncé (la fiche est en favori).
// Son nom reste « Favorite » dans les deux états : un lecteur d'écran annonce
// « Favorite, bouton bascule, enfoncé » ou « non enfoncé ». Changer le texte en plus
// ferait dire deux fois la même chose.
// Props : game, category, slug, les trois slugs qui désignent la fiche.
function FavoriteButton({ game, category, slug }) {
  const { user } = useUser()
  // Deux composants séparés : un visiteur n'appelle pas l'API (un hook ne peut pas être conditionnel)
  return user
    ? <SignedInFavoriteButton game={game} category={category} slug={slug} />
    : <VisitorFavoriteButton />
}

// Visiteur : le clic mène à la connexion, puis revient sur cette fiche (state.from, voir LoginPage)
function VisitorFavoriteButton() {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <button type="button" className="tag-badge tag-badge--text favorite-button" aria-pressed="false"
      title="Log in to save favorites"
      onClick={() => navigate('/login', { state: { from: location.pathname } })}>
      <StarIcon /> Favorite
    </button>
  )
}

function SignedInFavoriteButton({ game, category, slug }) {
  // État de départ : GET /api/me/favorites/{game}/{category}/{slug} -> { favorite }
  const { data, error, loading } = useApiData(favoritePath(game, category, slug))
  // Après un clic, la nouvelle valeur ; null tant qu'on n'a pas cliqué (on garde celle de l'API)
  const [changed, setChanged] = useState(null)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)

  const pressed = changed ?? data?.favorite ?? false

  async function toggle() {
    setSending(true)
    setFailed(false)
    try {
      if (pressed) {
        await removeFavorite(game, category, slug)
      } else {
        await addFavorite(game, category, slug)
      }
      // On ne change l'affichage qu'après la réponse du back : le bouton ne ment jamais
      setChanged(!pressed)
    } catch {
      setFailed(true)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="favorite">
      <button type="button" className="tag-badge tag-badge--text favorite-button" aria-pressed={pressed}
        title={pressed ? 'Remove from favorites' : 'Add to favorites'}
        // Désactivé pendant le chargement ou l'envoi : pas de double clic qui enverrait deux requêtes
        disabled={loading || sending || Boolean(error)} onClick={toggle}>
        <StarIcon filled={pressed} /> Favorite
      </button>
      {failed && <span className="favorite__error" role="alert">Could not update favorites. Please try again.</span>}
    </div>
  )
}

export default FavoriteButton
