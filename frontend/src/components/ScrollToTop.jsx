import { useEffect } from 'react'
import { useLocation } from 'react-router'

// Remonte en haut de la page à chaque changement d'adresse.
// Sans lui, React Router change le contenu sans toucher au défilement : en cliquant une carte
// en bas d'une page, la nouvelle page s'ouvrirait elle aussi en bas.
// Ne s'applique qu'au chemin (pathname) : un lien vers une ancre (#stats) garde son comportement.
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // N'affiche rien : le composant sert seulement à réagir au changement d'adresse
  return null
}

export default ScrollToTop
