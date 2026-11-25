import { useEffect, useState } from 'react'
import { getGame } from './games.js'

// Hook React : charge un jeu depuis l'API et se recharge quand le slug change.
// Renvoie { game, error, loading }.
export function useGame(gameSlug) {
  // On garde le slug avec le résultat : si le slug de l'URL a changé depuis,
  // le résultat stocké concerne l'ancien jeu, donc on est en train de charger le nouveau.
  const [result, setResult] = useState({ slug: null, game: null, error: null })

  useEffect(() => {
    // AbortController : annule la requête si on quitte la page (ou change de jeu) avant la réponse,
    // pour qu'une réponse en retard n'écrase pas celle du jeu affiché.
    const controller = new AbortController()

    getGame(gameSlug, { signal: controller.signal })
      .then((game) => setResult({ slug: gameSlug, game, error: null }))
      .catch((error) => {
        // Requête annulée volontairement : ce n'est pas une vraie erreur
        if (!controller.signal.aborted) setResult({ slug: gameSlug, game: null, error })
      })

    // Fonction de nettoyage : React l'appelle avant de relancer l'effet ou quand le composant disparaît
    return () => controller.abort()
  }, [gameSlug])

  if (result.slug !== gameSlug) {
    return { game: null, error: null, loading: true }
  }
  return { game: result.game, error: result.error, loading: false }
}
