// Exécuté avant chaque fichier de test (voir "setupFiles" dans vite.config.js).
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Ajoute les vérifications lisibles de jest-dom à expect : toBeInTheDocument, toHaveAttribute...
import '@testing-library/jest-dom/vitest'

// Retire de la page ce qu'un test a affiché, pour que le test suivant reparte d'une page vide.
// (Testing Library le fait tout seul seulement quand les fonctions de test sont globales ;
// ici on les importe explicitement depuis "vitest", donc on le fait à la main.)
afterEach(() => {
  cleanup()
})
