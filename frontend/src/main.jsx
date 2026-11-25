import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

// Point d'entrée du front : React affiche le composant App dans la div#root de index.html.
// StrictMode active des vérifications supplémentaires en développement (aucun effet en production).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
