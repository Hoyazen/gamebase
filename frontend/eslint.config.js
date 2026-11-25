// Configuration d'ESLint, l'outil qui repère les erreurs et les mauvaises pratiques dans le code JS.
// Lancement : npm run lint
import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'

export default defineConfig([
  // Dossier généré par "npm run build" : on ne l'analyse pas
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      // Règles de base recommandées par ESLint (variables inutilisées, code inatteignable...)
      js.configs.recommended,
      // Règles des hooks React (useState, useEffect... appelés au bon endroit, dépendances complètes)
      reactHooks.configs.flat.recommended,
      // Vérifie qu'un fichier de composant n'exporte que des composants (rechargement à chaud de Vite)
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      // Variables globales du navigateur (window, document, fetch...)
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Les noms en majuscule (composants React importés, constantes) ne sont pas signalés comme inutilisés
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
  {
    // Fichiers de configuration et tests exécutés par Node : on ajoute ses variables globales (process...)
    files: ['*.config.js', '**/*.test.{js,jsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
])
