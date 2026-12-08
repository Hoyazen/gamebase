import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],

  server: {
    // /api est transmis au back : une seule origine pour le navigateur, donc pas de CORS en dev.
    // `npm run preview` reprend ce proxy.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },

  test: {
    // simule un navigateur
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
})
