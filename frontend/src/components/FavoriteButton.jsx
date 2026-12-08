import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { addFavorite, favoritePath, removeFavorite } from '../api/favorites.js'
import { useApiData } from '../api/useApiData.js'
import { useUser } from '../api/userContext.js'
import { StarIcon } from './icons.jsx'
import './TagBadge.css'
import './FavoriteButton.css'

// Bouton à bascule (aria-pressed). Son nom reste « Favorite » : le lecteur d'écran annonce déjà l'état.
function FavoriteButton({ game, category, slug }) {
  const { user } = useUser()
  // un visiteur n'appelle pas l'API (un hook ne peut pas être conditionnel)
  return user
    ? <SignedInFavoriteButton game={game} category={category} slug={slug} />
    : <VisitorFavoriteButton />
}

// Visiteur : connexion, puis retour sur la fiche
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
  const { data, error, loading } = useApiData(favoritePath(game, category, slug))
  // null tant qu'on n'a pas cliqué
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
      // on attend la réponse : le bouton ne ment jamais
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
        // pas de double envoi
        disabled={loading || sending || Boolean(error)} onClick={toggle}>
        <StarIcon filled={pressed} /> Favorite
      </button>
      {failed && <span className="favorite__error" role="alert">Could not update favorites. Please try again.</span>}
    </div>
  )
}

export default FavoriteButton
