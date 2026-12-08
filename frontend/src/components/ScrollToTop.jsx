import { useEffect } from 'react'
import { useLocation } from 'react-router'

// Remonte en haut à chaque changement d'adresse (React Router ne le fait pas).
// Sauf s'il y a une ancre : useScrollToHash s'en charge.
function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

  return null
}

export default ScrollToTop
