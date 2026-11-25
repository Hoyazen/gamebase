import { useEffect } from 'react'
import { useLocation } from 'react-router'

// Remonte en haut de la page à chaque changement d'adresse.
// Sans lui, React Router change le contenu sans toucher au défilement : en cliquant une carte
// en bas d'une page, la nouvelle page s'ouvrirait elle aussi en bas.
// Une adresse avec une ancre (/#games) ne remonte pas : la page descend alors jusqu'à l'ancre
// (useScrollToHash). Passer de /#games à / remonte bien en haut (l'ancre a changé).
function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

  // N'affiche rien : le composant sert seulement à réagir au changement d'adresse
  return null
}

export default ScrollToTop
