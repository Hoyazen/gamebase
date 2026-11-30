import { Link, useOutletContext } from 'react-router'
import { AUDIT_PATH } from '../api/admin.js'
import { useApiData } from '../api/useApiData.js'
import PageHero from '../components/PageHero.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import TopBar from '../components/TopBar.jsx'
import { formatDateTime } from '../text.js'
import './AdminPage.css'

// Accueil de l'espace admin (/admin), réservé au rôle ADMIN (RequireAuth role="ADMIN" dans App.jsx).
// Pas de maquette : en-tête PageHero, titres SectionHeading et cadres .card du site.
// Les jeux et leurs catégories ; chaque catégorie mène à sa liste admin (/admin/<jeu>/<catégorie>, 4c).
// Puis les derniers changements du journal (« Recent changes », 4d).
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
        <RecentChanges />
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
              <Link to={`/admin/${game.slug}/${category.slug}`} className="card admin__category">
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

// Texte affiché pour chaque action du journal (valeurs de la colonne audit_events.action)
const ACTION_LABELS = { CREATE: 'Created', UPDATE: 'Edited', DELETE: 'Deleted' }

// Noms des colonnes, pour l'en-tête et les data-label (tableau en cartes sous 640px)
const COLUMNS = { date: 'Date', admin: 'Admin', action: 'Action', entry: 'Entry', fields: 'Changed fields' }

// Les 50 derniers changements du journal (GET /api/admin/audit), du plus récent au plus ancien.
// Le journal est écrit par le back dans la même transaction que chaque modification (4b).
function RecentChanges() {
  const { data: events, error, loading } = useApiData(AUDIT_PATH)
  const deleted = events ? deletedEntries(events) : new Set()

  return (
    <section className="section" aria-label="Recent changes">
      <SectionHeading title="Recent changes" />
      {loading && <p className="status-message admin__status">Loading…</p>}
      {error && <p className="status-message admin__status">Could not load the recent changes. Please try again later.</p>}
      {events && events.length === 0 && <p className="status-message admin__status">No changes yet.</p>}
      {events && events.length > 0 && (
        <table className="data-table" role="table">
          <thead role="rowgroup">
            <tr role="row">
              {Object.values(COLUMNS).map((label) => <th key={label} scope="col" role="columnheader">{label}</th>)}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {events.map((event) => (
              <tr key={event.id} role="row">
                <td role="cell" data-label={COLUMNS.date}>
                  <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
                </td>
                <td role="cell" data-label={COLUMNS.admin}>{event.username}</td>
                <td role="cell" data-label={COLUMNS.action}>{ACTION_LABELS[event.action] ?? event.action}</td>
                <td role="cell" data-label={COLUMNS.entry}>
                  <EventEntry event={event} exists={!deleted.has(entryKey(event))} />
                </td>
                <td role="cell" data-label={COLUMNS.fields}>
                  {event.changedFields ?? <span className="admin-table__none">–</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

// La fiche d'un événement : un lien vers sa page de modification si elle existe encore,
// sinon son slug en texte (un lien vers une fiche supprimée mènerait à une 404)
function EventEntry({ event, exists }) {
  const label = <code>{event.slug}</code>
  return (
    <>
      {exists
        ? <Link to={`/admin/${event.game}/${event.category}/${event.slug}/edit`}>{label}</Link>
        : label}
      <span className="admin-table__slug">{`${event.game} / ${event.category}`}</span>
    </>
  )
}

// Une fiche est identifiée par ses trois slugs (un slug n'est unique que dans sa catégorie)
function entryKey(event) {
  return `${event.game}/${event.category}/${event.slug}`
}

// Les fiches dont l'événement le plus récent est une suppression.
// La liste va du plus récent au plus ancien : le premier événement vu pour une fiche est son dernier état.
// Une fiche supprimée puis recréée a « Created » comme dernier événement : elle garde son lien.
function deletedEntries(events) {
  const seen = new Set()
  const deleted = new Set()
  for (const event of events) {
    const key = entryKey(event)
    if (!seen.has(key)) {
      seen.add(key)
      if (event.action === 'DELETE') deleted.add(key)
    }
  }
  return deleted
}

export default AdminPage
