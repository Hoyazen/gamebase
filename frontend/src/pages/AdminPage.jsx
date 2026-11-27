import { Link, useOutletContext } from 'react-router'
import { useApiData } from '../api/useApiData.js'
import PageHero from '../components/PageHero.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import TopBar from '../components/TopBar.jsx'
import './AdminPage.css'

// Accueil de l'espace admin (/admin), réservé au rôle ADMIN (RequireAuth role="ADMIN" dans App.jsx).
// Pas de maquette : en-tête PageHero, titres SectionHeading et cadres .card du site.
// Étape 4a : lecture seule, les jeux et leurs catégories. Les listes de fiches à modifier
// arrivent en 4c : les liens mènent pour l'instant aux pages publiques des catégories.
function AdminPage() {
  // La liste des jeux est déjà chargée par SiteLayout
  const games = useOutletContext()
  // Un jeu « Coming soon » n'a pas de base de données : rien à administrer
  const liveGames = games.filter((game) => !game.comingSoon)

  return (
    <>
      <title>Gamebase – Admin</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: 'My account', to: '/account' }, { label: 'Admin' }]} />
      <PageHero eyebrow="Gamebase" title="Admin" intro="Manage the entries of each game."
        banner={liveGames[0]?.banner} />

      <div className="page-content page-content--compact">
        {liveGames.map((game) => <AdminGameSection key={game.slug} game={game} />)}
      </div>
    </>
  )
}

// Un jeu et ses catégories. Les catégories viennent de GET /api/games/{game},
// la même route que la page du jeu : aucune route admin n'est nécessaire pour les lire.
function AdminGameSection({ game }) {
  const { data, error, loading } = useApiData(`/games/${game.slug}`)

  return (
    <section className="section" aria-label={game.name}>
      <SectionHeading title={game.name} link={{ to: `/${game.slug}`, label: 'Open game' }} />
      {loading && <p className="status-message">Loading…</p>}
      {error && <p className="status-message">Could not load this game. Please try again later.</p>}
      {data && (
        <ul className="admin__categories">
          {data.categories.map((category) => (
            <li key={category.slug}>
              <Link to={`/${game.slug}/${category.slug}`} className="card admin__category">
                <span className="admin__category-name">{category.name}</span>
                {category.description && <span className="admin__category-desc">{category.description}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default AdminPage
