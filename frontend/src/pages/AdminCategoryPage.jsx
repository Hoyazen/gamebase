import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { entriesPath } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import { useGameCategory } from '../api/useGameCategory.js'
import EntryImage from '../components/EntryImage.jsx'
import { FormNotice } from '../components/FormMessage.jsx'
import PageHero from '../components/PageHero.jsx'
import RarityBadge from '../components/RarityBadge.jsx'
import SearchBox from '../components/SearchBox.jsx'
import TopBar from '../components/TopBar.jsx'
import { formatDate, withArticle } from '../text.js'
import NotFoundPage from './NotFoundPage.jsx'
import './AdminPage.css'

// Noms des colonnes du tableau, écrits une seule fois : pour l'en-tête et pour les data-label
// (le nom affiché devant chaque valeur quand le tableau devient une liste de cartes, sous 640px)
const COLUMNS = { image: 'Image', name: 'Name', rarity: 'Rarity', updated: 'Last updated' }

// Liste admin d'une catégorie (/admin/silver-palace/weapons), réservée au rôle ADMIN (App.jsx).
// Pas de maquette : en-tête PageHero, recherche SearchBox, et un tableau plutôt que des cartes :
// l'admin compare et cherche une fiche, il ne parcourt pas la liste.
// Les fiches viennent de la route publique de la liste (GET /api/games/{game}/{category}).
function AdminCategoryPage() {
  const { game: gameSlug, category: categorySlug } = useParams()
  const { game, category, loading, error, notFound } = useGameCategory(gameSlug, categorySlug)

  if (notFound) return <NotFoundPage />
  if (loading) return <p className="status-message loading-space">Loading…</p>
  if (error) return <p className="status-message">Could not load this page. Please try again later.</p>

  // key : changer de catégorie remet la recherche à zéro
  return <AdminEntryList key={`${game.slug}/${category.slug}`} game={game} category={category} />
}

function AdminEntryList({ game, category }) {
  const { data: entries, error, loading } = useApiData(entriesPath(game.slug, category.slug))
  const [query, setQuery] = useState('')
  // Message laissé par la page précédente (« Entry deleted. »), dans l'état de navigation de React Router.
  // On vérifie que c'est bien un texte avant de l'afficher.
  const notice = useLocation().state?.notice
  const itemName = category.itemName ?? category.name.toLowerCase()
  const listPath = `/admin/${game.slug}/${category.slug}`

  // Recherche dans le nom et dans le slug (l'admin connaît souvent le slug, celui de l'adresse)
  const search = query.trim().toLowerCase()
  const shown = (entries ?? []).filter((entry) =>
    !search || entry.name.toLowerCase().includes(search) || entry.slug.includes(search))

  return (
    <>
      <title>{`Admin – ${category.name} – ${game.name} – Gamebase`}</title>
      <TopBar crumbs={[
        { label: 'Gamebase', to: '/' },
        { label: 'Admin', to: '/admin' },
        { label: game.name, to: '/admin' },
        { label: category.name },
      ]} />
      <PageHero eyebrow={`Admin · ${game.name}`} title={category.name}
        intro={`Create, edit and delete the ${category.name.toLowerCase()} of ${game.name}.`} banner={game.banner} />

      <div className="page-content page-content--compact">
        <section className="admin-list" aria-label={category.name}>
          <FormNotice notice={typeof notice === 'string' ? notice : null} />

          <div className="admin-list__toolbar">
            <div className="admin-list__search">
              <SearchBox label={`Search ${withArticle(itemName)}`} placeholder={`Search ${withArticle(itemName)}…`}
                value={query} onChange={setQuery} />
            </div>
            <Link to={`${listPath}/new`} className="btn btn-accent">New entry</Link>
          </div>

          {loading && <p className="status-message">Loading…</p>}
          {error && <p className="status-message">Could not load this list. Please try again later.</p>}
          {entries && (
            <>
              <p className="admin-list__count" aria-live="polite">
                <strong>{shown.length}</strong> of {entries.length} {category.name.toLowerCase()}
              </p>
              {shown.length > 0 ? (
                <EntryTable entries={shown} listPath={listPath} />
              ) : (
                <div className="empty-state">
                  <span className="empty-state__title">{`No ${itemName} found`}</span>
                  <span className="empty-state__text">Try another search, or create a new entry.</span>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </>
  )
}

// Le tableau des fiches. Même structure que le tableau des cookies (Privacy Policy) :
// un vrai <table> avec les rôles ARIA, qui devient une liste de cartes sous 640px (.data-table, global.css).
function EntryTable({ entries, listPath }) {
  return (
    <table className="data-table admin-table" role="table">
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">{COLUMNS.image}</th>
          <th scope="col" role="columnheader">{COLUMNS.name}</th>
          <th scope="col" role="columnheader">{COLUMNS.rarity}</th>
          <th scope="col" role="columnheader">{COLUMNS.updated}</th>
          {/* Colonne des liens : son titre n'est lu que par les lecteurs d'écran */}
          <th scope="col" role="columnheader"><span className="visually-hidden">Actions</span></th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {entries.map((entry) => (
          <tr key={entry.slug} role="row">
            <td role="cell" data-label={COLUMNS.image}>
              {/* Image décorative : le nom est écrit dans la cellule suivante */}
              <span className="admin-table__thumb"><EntryImage src={entry.image} /></span>
            </td>
            <td role="cell" data-label={COLUMNS.name}>
              <span className="admin-table__name">{entry.name}</span>
              <code className="admin-table__slug">{entry.slug}</code>
            </td>
            <td role="cell" data-label={COLUMNS.rarity}>
              {entry.rarity ? <RarityBadge rarity={entry.rarity} /> : <span className="admin-table__none">None</span>}
            </td>
            <td role="cell" data-label={COLUMNS.updated}>
              {/* null : la fiche n'a jamais été modifiée par l'admin (elle vient du jeu d'essai) */}
              {entry.updatedAt
                ? <time dateTime={entry.updatedAt}>{formatDate(entry.updatedAt)}</time>
                : <span className="admin-table__none">Never</span>}
            </td>
            <td role="cell" className="admin-table__actions">
              {/* aria-label : « Edit » seul ne dirait pas quelle fiche, quand on parcourt les liens de la page */}
              <Link to={`${listPath}/${entry.slug}/edit`} className="btn btn-ghost admin-table__edit"
                aria-label={`Edit ${entry.name}`}>
                Edit
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default AdminCategoryPage
