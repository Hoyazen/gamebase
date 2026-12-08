import { useEffect, useState } from 'react'
import { getJson } from './client.js'

// Charge GET /api<path> et recharge quand path change. Renvoie { data, error, loading }.
export function useApiData(path) {
  // Résultat d'un autre path = on charge la nouvelle page
  const [result, setResult] = useState({ path: null, data: null, error: null })

  useEffect(() => {
    // Une réponse en retard ne doit pas écraser la page affichée
    const controller = new AbortController()

    getJson(path, { signal: controller.signal })
      .then((data) => setResult({ path, data, error: null }))
      .catch((error) => {
        // annulation volontaire, pas une erreur
        if (!controller.signal.aborted) setResult({ path, data: null, error })
      })

    return () => controller.abort()
  }, [path])

  if (result.path !== path) {
    return { data: null, error: null, loading: true }
  }
  return { data: result.data, error: result.error, loading: false }
}
