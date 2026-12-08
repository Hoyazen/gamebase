// Lancé avant chaque fichier de test.
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// 5 s au lieu d'une : le premier test d'un fichier peut dépasser 1 s sur une machine chargée.
// Un test qui passe n'est pas ralenti.
configure({ asyncUtilTimeout: 5000 })

import '@testing-library/jest-dom/vitest'

// Vide la page entre deux tests (pas automatique, car on importe les fonctions de vitest)
afterEach(() => {
  cleanup()
})
