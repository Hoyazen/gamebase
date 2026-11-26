import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
// CSS communs : la police, les variables (couleurs, tailles), puis les règles qui les utilisent
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/global.css'

// Point d'entrée du front : React affiche le composant App dans la div#root de index.html.
// StrictMode active des vérifications supplémentaires en développement (aucun effet en production).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
