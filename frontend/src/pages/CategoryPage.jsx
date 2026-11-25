import { useState } from 'react'
import { useOutletContext, useParams } from 'react-router'
import { entriesPath } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import CommunityStrip from '../components/CommunityStrip.jsx'
import EntryCard from '../components/EntryCard.jsx'
import FilterGroup from '../components/FilterGroup.jsx'
import { CloseIcon } from '../components/icons.jsx'
import PageHero from '../components/PageHero.jsx'
import SearchBox from '../components/SearchBox.jsx'
import TopBar from '../components/TopBar.jsx'
import { withArticle } from '../text.js'
import NotFoundPage from './NotFoundPage.jsx'
import './CategoryPage.css'

// Page de liste d'une catégorie (/silver-palace/weapons, ...), maquette SilverPalaceWeapons.dc.html.
// Une seule page pour toutes les catégories : les textes viennent de la catégorie (API).
function CategoryPage() {
  const game = useOutletContext()
  const { category: categorySlug } = useParams()
  // Le jeu (déjà chargé par GameLayout) connaît ses catégories : inutile d'appeler l'API
  // pour savoir qu'une catégorie n'existe pas.
  const category = game.categories.find((item) => item.slug === categorySlug)

  if (!category) {
    return <NotFoundPage />
  }

  // key : changer de catégorie recrée la liste, ce qui remet la recherche et les filtres à zéro
  return <CategoryList key={category.slug} game={game} category={category} />
}

// Valeur du filtre de rareté quand aucun filtre n'est choisi
const ALL = 'all'

function CategoryList({ game, category }) {
  const { data: entries, error, loading } = useApiData(entriesPath(game.slug, category.slug))
  // État de la page : le texte recherché et la rareté choisie
  const [query, setQuery] = useState('')
  const [rarity, setRarity] = useState(ALL)

  // Nom d'une fiche au singulier ("weapon") et au pluriel ("weapons"), pour les textes de la page
  const itemName = category.itemName ?? category.name.toLowerCase()
  const pluralName = category.name.toLowerCase()

  function resetFilters() {
    setQuery('')
    setRarity(ALL)
  }

  return (
    <>
      <title>{`${category.name} – ${game.name} – Gamebase`}</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: game.name, to: `/${game.slug}` }, { label: category.name }]} />
      <PageHero eyebrow={game.name} title={category.name} intro={category.intro} banner={game.banner} />

      <div className="page-content page-content--compact">
        <section className="list-section" aria-label={category.name}>
          {loading && <p className="list-status">Loading…</p>}
          {error && <p className="list-status">Could not load this list. Please try again later.</p>}
          {entries && (
            <EntryList
              game={game}
              category={category}
              entries={entries}
              query={query}
              rarity={rarity}
              itemName={itemName}
              pluralName={pluralName}
              onQueryChange={setQuery}
              onRarityChange={setRarity}
              onReset={resetFilters}
            />
          )}
        </section>

        <CommunityStrip gameName={game.name} />
      </div>
    </>
  )
}

// Recherche, filtres, compteur et grille, une fois les fiches chargées
function EntryList({ game, category, entries, query, rarity, itemName, pluralName, onQueryChange, onRarityChange, onReset }) {
  // Raretés présentes dans la liste, de la plus haute à la plus basse (5, 4, 3).
  // new Set retire les doublons ; les fiches sans rareté sont ignorées.
  const rarities = [...new Set(entries.map((entry) => entry.rarity).filter((value) => value != null))]
    .sort((a, b) => b - a)
  // Le filtre n'a d'intérêt que s'il y a au moins deux raretés différentes (comme la maquette)
  const rarityOptions = rarities.length >= 2
    ? [{ value: ALL, label: 'All' }, ...rarities.map((value) => ({ value: String(value), label: `${value}★` }))]
    : null

  // Filtrage dans le navigateur : la liste est courte, c'est instantané et sans appel à l'API.
  // La recherche ignore les majuscules et les espaces autour du texte.
  const search = query.trim().toLowerCase()
  const shown = entries.filter((entry) =>
    (rarity === ALL || String(entry.rarity) === rarity) &&
    (!search || entry.name.toLowerCase().includes(search)))
  const isFiltered = query !== '' || rarity !== ALL

  return (
    <>
      <div className="toolbar">
        <div className="toolbar__search">
          <SearchBox
            label={`Search ${withArticle(itemName)}`}
            placeholder={`Search ${withArticle(itemName)}…`}
            value={query}
            onChange={onQueryChange}
          />
        </div>
        {rarityOptions && (
          <div className="toolbar__filters">
            <FilterGroup label="Rarity" options={rarityOptions} value={rarity} onChange={onRarityChange} />
          </div>
        )}
      </div>

      <div className="results-bar">
        {/* aria-live : les lecteurs d'écran annoncent le nouveau nombre quand on filtre */}
        <span className="results-bar__count" aria-live="polite">
          <strong>{shown.length}</strong> of {entries.length} {pluralName}
        </span>
        {isFiltered && (
          <button type="button" className="reset-btn" onClick={onReset}>
            <CloseIcon size={16} /> Reset filters
          </button>
        )}
      </div>

      {shown.length > 0 ? (
        <div className="entry-grid">
          {shown.map((entry) => (
            <EntryCard
              key={entry.slug}
              to={`/${game.slug}/${category.slug}/${entry.slug}`}
              // Le nom court s'il existe ("Bloodbath"), sinon le nom complet
              name={entry.shortName ?? entry.name}
              image={entry.image}
              rarity={entry.rarity}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-state__title">{`No ${itemName} found`}</span>
          <span className="empty-state__text">Try another filter or reset the search.</span>
          <button type="button" className="empty-state__button" onClick={onReset}>Reset filters</button>
        </div>
      )}
    </>
  )
}

export default CategoryPage
