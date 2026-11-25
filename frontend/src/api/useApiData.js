import { useEffect, useState } from 'react'
import { getJson } from './client.js'

// Hook React générique : charge GET /api<path> et se recharge quand path change.
// Renvoie { data, error, loading }.
// Utilisé par toutes les pages, pour ne pas recopier la logique de chargement et d'annulation.
export function useApiData(path) {
  // On garde le path avec le résultat : si le path a changé depuis, le résultat stocké
  // concerne l'ancienne page, donc on est en train de charger la nouvelle.
  const [result, setResult] = useState({ path: null, data: null, error: null })

  useEffect(() => {
    // AbortController : annule la requête si on quitte la page avant la réponse,
    // pour qu'une réponse en retard n'écrase pas celle de la page affichée.
    const controller = new AbortController()

    getJson(path, { signal: controller.signal })
      .then((data) => setResult({ path, data, error: null }))
      .catch((error) => {
        // Requête annulée volontairement : ce n'est pas une vraie erreur
        if (!controller.signal.aborted) setResult({ path, data: null, error })
      })

    // Fonction de nettoyage : React l'appelle avant de relancer l'effet ou quand le composant disparaît
    return () => controller.abort()
  }, [path])

  if (result.path !== path) {
    return { data: null, error: null, loading: true }
  }
  return { data: result.data, error: result.error, loading: false }
}
