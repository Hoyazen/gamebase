import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import GameLayout from './components/GameLayout.jsx'
import GamesProvider from './components/GamesProvider.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import SiteLayout from './components/SiteLayout.jsx'
import UserProvider from './components/UserProvider.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

// Découpage du code par page : lazy() + import() font de chaque page un fichier JavaScript séparé,
// téléchargé seulement quand on ouvre cette page (et gardé ensuite par le navigateur).
// Avant, toutes les pages étaient dans un seul fichier, et l'audit Lighthouse signalait
// environ 48 Ko de JavaScript inutile sur chaque page.
// Le message affiché pendant ce téléchargement est donné par <Suspense>, dans GameLayout et SiteLayout.
// Les mises en page et la page 404 restent dans le fichier principal : elles servent sur toutes les pages.
const AccountPage = lazy(() => import('./pages/AccountPage.jsx'))
// Espace admin : chargé seulement par un ADMIN, un visiteur ne télécharge jamais son code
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
          {/* Réservée aux connectés : un visiteur est envoyé sur /login (RequireAuth) */}
          <Route path="account" element={<RequireAuth><AccountPage /></RequireAuth>} />
          <Route path="account/favorites" element={<RequireAuth><FavoritesPage /></RequireAuth>} />
          {/* Réservée au rôle ADMIN : un visiteur ou un connecté sans ce rôle voit la 404 (la page ne se révèle pas).
              Chemin fixe : préféré à "/:game", donc "admin" n'est jamais pris pour un jeu. */}
          <Route path="admin" element={<RequireAuth role="ADMIN"><AdminPage /></RequireAuth>} />
          {/* Liste d'une catégorie, création et modification d'une fiche (4c), même protection.
              "admin" et "new" sont des segments fixes : React Router préfère ces routes à "/:game/..." */}
          <Route path="admin/:game/:category"
            element={<RequireAuth role="ADMIN"><AdminCategoryPage /></RequireAuth>} />
          <Route path="admin/:game/:category/new"
            element={<RequireAuth role="ADMIN"><AdminEntryPage mode="create" /></RequireAuth>} />
          <Route path="admin/:game/:category/:slug/edit"
            element={<RequireAuth role="ADMIN"><AdminEntryPage mode="edit" /></RequireAuth>} />
          {/* Pages légales, publiques : liens dans le footer et dans le formulaire d'inscription */}
          <Route path="terms" element={<TermsPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="legal" element={<LegalNoticePage />} />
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
      {/* UserProvider : GET /api/me une seule fois pour tout le site (qui est connecté ?).
          Il est ici, en dehors d'AppRoutes : les tests des pages affichent AppRoutes seul et voient
          donc un visiteur (valeur par défaut du contexte), sans appel de plus à simuler.
          Les tests du compte ajoutent eux-mêmes un UserProvider. */}
      <UserProvider>
        <AppRoutes />
      </UserProvider>
    </BrowserRouter>
  )
}

export default App
