import { Link, useOutletContext } from 'react-router'
import { AUDIT_PATH, CONSISTENCY_PATH } from '../api/admin.js'
import { useApiData } from '../api/useApiData.js'
import PageHero from '../components/PageHero.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import TopBar from '../components/TopBar.jsx'
import { formatDateTime } from '../text.js'
import './AdminPage.css'

// Accueil admin : jeux et catégories, derniers changements, contrôle de cohérence entre les deux bases.
function AdminPage() {
  const games = useOutletContext()
  // un jeu à venir n'a rien à administrer
  const liveGames = games.filter((game) => !game.comingSoon)

  return (
    <>
      <title>Gamebase - Admin</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: 'My account', to: '/account' }, { label: 'Admin' }]} />
      <PageHero eyebrow="Gamebase" title="Admin" intro="Manage the entries of each game."
        banner={liveGames[0]?.banner} />

      <div className="page-content page-content--compact">
        {liveGames.map((game) => <AdminGameSection key={game.slug} game={game} />)}
        <RecentChanges />
        <DataConsistency />
      </div>
    </>
  )
}

// Catégories lues avec la route publique du jeu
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

// valeurs de audit_events.action
const ACTION_LABELS = { CREATE: 'Created', UPDATE: 'Edited', DELETE: 'Deleted' }

// en-tête et data-label (tableau en cartes sous 640px)
const COLUMNS = { date: 'Date', admin: 'Admin', action: 'Action', entry: 'Entry', fields: 'Changed fields' }

// Les 50 derniers changements, du plus récent au plus ancien.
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
                  {event.changedFields ?? <span className="admin-table__none">-</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

// Lien seulement si la fiche existe encore (sinon 404)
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

// un slug n'est unique que dans sa catégorie
function entryKey(event) {
  return `${event.game}/${event.category}/${event.slug}`
}

// Fiches dont le dernier événement est une suppression. La liste va du plus récent au plus ancien,
// donc le premier événement vu est le dernier état (une fiche recréée garde son lien).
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

function count(number, singular, plural) {
  return `${number} ${number === 1 ? singular : plural}`
}

const KEY_COLUMNS = { game: 'Game', category: 'Category', slug: 'Slug' }

// Contrôle lancé à chaque ouverture : le back compare, cette section affiche.
function DataConsistency() {
  const { data: report, error, loading } = useApiData(CONSISTENCY_PATH)

  return (
    <section className="section" aria-label="Data consistency">
      <SectionHeading title="Data consistency" />
      {loading && <p className="status-message admin__status">Checking…</p>}
      {error && <p className="status-message admin__status">Could not run the consistency check. Please try again later.</p>}
      {report && (
        <div className="admin-consistency">
          <p className="admin-consistency__text">
            Compared {count(report.entriesChecked, 'entry', 'entries')} in PostgreSQL
            with {count(report.documentsChecked, 'detail document', 'detail documents')} in MongoDB.
          </p>
          <OrphanDocuments orphans={report.orphanDocuments} />
          <EntriesWithoutDocument entries={report.entriesWithoutDocument} />
        </div>
      )}
    </section>
  )
}

// Documents sans fiche : la vraie incohérence. Correction décrite dans docs/admin.md.
function OrphanDocuments({ orphans }) {
  if (orphans.length === 0) {
    return <p className="admin-consistency__text">No orphan document: every MongoDB document has its entry.</p>
  }
  return (
    <>
      <p className="admin-consistency__text">
        <strong className="admin-consistency__problem">
          {count(orphans.length, 'orphan document', 'orphan documents')}
        </strong>
        {' '}in MongoDB, without an entry. They are not shown on the site. Recreate the entry with the same slug
        to reuse the document, or delete the document in MongoDB.
      </p>
      <table className="data-table" role="table" aria-label="Orphan documents">
        <thead role="rowgroup">
          <tr role="row">
            {Object.values(KEY_COLUMNS).map((label) => <th key={label} scope="col" role="columnheader">{label}</th>)}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {orphans.map((key) => (
            <tr key={entryKey(key)} role="row">
              <td role="cell" data-label={KEY_COLUMNS.game}>{key.game}</td>
              <td role="cell" data-label={KEY_COLUMNS.category}>{key.category}</td>
              <td role="cell" data-label={KEY_COLUMNS.slug}><code>{key.slug}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

// Fiches sans document : souvent normal (catalysts), donc replié par défaut.
function EntriesWithoutDocument({ entries }) {
  if (entries.length === 0) {
    return <p className="admin-consistency__text">Every entry has a MongoDB document.</p>
  }
  return (
    <details className="admin-consistency__details">
      <summary>{count(entries.length, 'entry', 'entries')} without a MongoDB document</summary>
      <p className="admin-consistency__text">
        Usually normal: these entries only have the common fields, and their page shows no details.
        Edit an entry to add its details.
      </p>
      <ul className="admin-consistency__list">
        {entries.map((key) => (
          <li key={entryKey(key)}>
            <Link to={`/admin/${key.game}/${key.category}/${key.slug}/edit`}><code>{key.slug}</code></Link>
            <span className="admin-table__slug">{`${key.game} / ${key.category}`}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}

export default AdminPage
