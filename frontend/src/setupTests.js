// Exécuté avant chaque fichier de test (voir "setupFiles" dans vite.config.js).
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// Délai d'attente de findBy... et waitFor : 5 secondes au lieu d'une (valeur par défaut).
// Pourquoi : le premier test de chaque fichier est le plus lent, car le code de React, de React Router
// et de jsdom s'exécute pour la première fois (le moteur JavaScript ne l'a pas encore optimisé).
// Mesuré sur la fiche Bloodbath : 370 ms au calme, jusqu'à 1 160 ms quand la machine est chargée,
// contre 20 à 270 ms pour le test suivant. Au-delà d'une seconde, findBy abandonnait : le test
// échouait alors que la page allait s'afficher. Un test qui passe ne va pas plus lentement
// (findBy répond dès que l'élément apparaît) ; seul un test vraiment en échec met 5 s à le dire.
configure({ asyncUtilTimeout: 5000 })

// Ajoute les vérifications lisibles de jest-dom à expect : toBeInTheDocument, toHaveAttribute...
import '@testing-library/jest-dom/vitest'

// Retire de la page ce qu'un test a affiché, pour que le test suivant reparte d'une page vide.
// (Testing Library le fait tout seul seulement quand les fonctions de test sont globales ;
// ici on les importe explicitement depuis "vitest", donc on le fait à la main.)
afterEach(() => {
  cleanup()
})
