import { useEffect } from 'react'
import { useLocation } from 'react-router'

// Défile jusqu'à l'ancre (/#games) : le navigateur ne le fait pas quand React Router change de page.
// location.key change à chaque clic, même sur le même lien.
export function useScrollToHash() {
  const { hash, key } = useLocation()

  useEffect(() => {
    if (!hash) return
    const element = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (element) element.scrollIntoView()
  }, [hash, key])
}
