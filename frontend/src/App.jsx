import { BrowserRouter, Route, Routes } from 'react-router'
import GameLayout from './components/GameLayout.jsx'
import GamesProvider from './components/GamesProvider.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import SiteLayout from './components/SiteLayout.jsx'
import CategoryPage from './pages/CategoryPage.jsx'
import EntryPage from './pages/EntryPage.jsx'
import GamePage from './pages/GamePage.jsx'
import GuidesPage from './pages/GuidesPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import TierListPage from './pages/TierListPage.jsx'

// Les routes du site. Séparées de App pour pouvoir les tester avec un MemoryRouter
// (un routeur en mémoire, sans vraie barre d'adresse).
export function AppRoutes() {
  return (
    // GamesProvider autour de toutes les routes : GET /api/games est appelé une seule fois pour tout le site.
    // Il est dans AppRoutes (et pas dans App) pour que les tests des pages, qui affichent AppRoutes, l'aient aussi.
    <GamesProvider>
      <Routes>
        {/* Pages de Gamebase hors d'un jeu : SiteLayout (sidebar des jeux, footer).
            Route sans "path" : elle ajoute seulement la mise en page autour de ses routes enfants. */}
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          {/* Chemin fixe : préféré à "/:game", donc "login" n'est jamais pris pour un jeu */}
          <Route path="login" element={<LoginPage />} />
        </Route>

        {/* Toutes les pages d'un jeu partagent GameLayout (sidebar du jeu, footer) */}
        <Route path="/:game" element={<GameLayout />}>
          <Route index element={<GamePage />} />
          {/* Chemin fixe : React Router le préfère toujours à ":category", quel que soit l'ordre */}
          <Route path="guides" element={<GuidesPage />} />
          <Route path="tier-list" element={<TierListPage />} />
          {/* Liste d'une catégorie : /silver-palace/weapons. Une catégorie inconnue affiche la 404. */}
          <Route path=":category" element={<CategoryPage />} />
          {/* Fiche : /silver-palace/weapons/bloodbath. La catégorie est dans l'URL, car un slug
              n'est unique que dans sa catégorie. */}
          <Route path=":category/:slug" element={<EntryPage />} />
          {/* Sous-page inconnue (ou pas encore codée) : 404 dans la mise en page du jeu */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </GamesProvider>
  )
}

// BrowserRouter : le routeur qui lit et modifie la vraie barre d'adresse du navigateur
function App() {
  return (
    <BrowserRouter>
      {/* En dehors d'AppRoutes : les tests des pages n'ont pas de vraie fenêtre qui défile */}
      <ScrollToTop />
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
