import { useEffect } from 'react'
import { useLocation } from 'react-router'

// Fait défiler la page jusqu'à l'élément de l'ancre de l'adresse (/#games -> id="games").
// Le navigateur le fait tout seul quand il charge une page, mais pas quand React Router change
// la page sans la recharger. La page qui contient l'ancre appelle ce hook : son effet s'exécute
// après l'affichage de la page, donc quand l'élément existe (les jeux sont déjà chargés).
// location.key change à chaque clic, même sur le même lien : cliquer deux fois sur
// "All games" redescend à la section à chaque fois, même après avoir défilé ailleurs.
export function useScrollToHash() {
  const { hash, key } = useLocation()

  useEffect(() => {
    if (!hash) return
    // "#games" -> "games" ; decodeURIComponent pour une ancre avec des caractères encodés
    const element = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (element) element.scrollIntoView()
  }, [hash, key])
}
