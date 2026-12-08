import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import GameLayout from './components/GameLayout.jsx'
import GamesProvider from './components/GamesProvider.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import SiteLayout from './components/SiteLayout.jsx'
import UserProvider from './components/UserProvider.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

// Une page = un fichier JS téléchargé seulement quand on l'ouvre (Lighthouse signalait ~48 Ko inutiles).
// Les layouts et la 404 restent dans le fichier principal.
const AccountPage = lazy(() => import('./pages/AccountPage.jsx'))
// un visiteur ne télécharge jamais le code de l'admin
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
const AdminCategoryPage = lazy(() => import('./pages/AdminCategoryPage.jsx'))
const AdminEntryPage = lazy(() => import('./pages/AdminEntryPage.jsx'))
const CategoryPage = lazy(() => import('./pages/CategoryPage.jsx'))
const EntryPage = lazy(() => import('./pages/EntryPage.jsx'))
const FavoritesPage = lazy(() => import('./pages/FavoritesPage.jsx'))
const GamePage = lazy(() => import('./pages/GamePage.jsx'))
const GuidesPage = lazy(() => import('./pages/GuidesPage.jsx'))
const HomePage = lazy(() => import('./pages/HomePage.jsx'))
const LegalNoticePage = lazy(() => import('./pages/LegalNoticePage.jsx'))
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage.jsx'))
const TermsPage = lazy(() => import('./pages/TermsPage.jsx'))
const TierListPage = lazy(() => import('./pages/TierListPage.jsx'))

// À part de App pour pouvoir le tester avec un MemoryRouter
export function AppRoutes() {
  return (
    // GET /api/games une seule fois pour tout le site (ici pour que les tests des pages l'aient aussi)
    <GamesProvider>
      <Routes>
        {/* Pages hors d'un jeu. Route sans path : elle ajoute seulement la mise en page. */}
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          {/* Chemin fixe, préféré à "/:game" */}
          <Route path="login" element={<LoginPage />} />
          <Route path="account" element={<RequireAuth><AccountPage /></RequireAuth>} />
          <Route path="account/favorites" element={<RequireAuth><FavoritesPage /></RequireAuth>} />
          {/* Un non-admin voit la 404 : la page ne se révèle pas */}
          <Route path="admin" element={<RequireAuth role="ADMIN"><AdminPage /></RequireAuth>} />
          <Route path="admin/:game/:category"
            element={<RequireAuth role="ADMIN"><AdminCategoryPage /></RequireAuth>} />
          <Route path="admin/:game/:category/new"
            element={<RequireAuth role="ADMIN"><AdminEntryPage mode="create" /></RequireAuth>} />
          <Route path="admin/:game/:category/:slug/edit"
            element={<RequireAuth role="ADMIN"><AdminEntryPage mode="edit" /></RequireAuth>} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="legal" element={<LegalNoticePage />} />
        </Route>

        <Route path="/:game" element={<GameLayout />}>
          <Route index element={<GamePage />} />
          {/* Chemin fixe, préféré à ":category" */}
          <Route path="guides" element={<GuidesPage />} />
          <Route path="tier-list" element={<TierListPage />} />
          <Route path=":category" element={<CategoryPage />} />
          {/* La catégorie est dans l'URL : un slug n'est unique que dans sa catégorie */}
          <Route path=":category/:slug" element={<EntryPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </GamesProvider>
  )
}

function App() {
  return (
    <BrowserRouter>
      {/* Hors d'AppRoutes : les tests des pages n'ont pas de fenêtre qui défile */}
      <ScrollToTop />
      {/* Hors d'AppRoutes : les tests des pages voient un visiteur, sans appel à simuler */}
      <UserProvider>
        <AppRoutes />
      </UserProvider>
    </BrowserRouter>
  )
}

export default App
