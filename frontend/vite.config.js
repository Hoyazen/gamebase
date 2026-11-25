import react from '@vitejs/plugin-react'
// defineConfig de "vitest/config" accepte la même configuration que Vite, plus la partie "test"
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],

  server: {
    // Proxy de développement : quand le front appelle /api/..., Vite transmet la requête au back
    // (Spring Boot sur le port 8080). Pour le navigateur, tout vient du même serveur (port 5173),
    // donc pas besoin de configurer CORS en développement.
    // `npm run preview` (la version de production, port 4173) reprend ce même proxy :
    // sans section "preview.proxy", Vite utilise "server.proxy". Utile pour tester avec Lighthouse.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },

  test: {
    // jsdom simule un navigateur (document, window...) pour tester les composants React
    environment: 'jsdom',
    // Fichier exécuté avant chaque fichier de test (vérifications jest-dom, nettoyage)
    setupFiles: './src/setupTests.js',
  },
})
