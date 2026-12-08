import { useState } from 'react'
import { useOutletContext, useParams } from 'react-router'
import { entriesPath } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import CommunityStrip from '../components/CommunityStrip.jsx'
import EntryCard from '../components/EntryCard.jsx'
import EntryTile from '../components/EntryTile.jsx'
import FilterGroup from '../components/FilterGroup.jsx'
import { CloseIcon } from '../components/icons.jsx'
import PageHero from '../components/PageHero.jsx'
import SearchBox from '../components/SearchBox.jsx'
import TopBar from '../components/TopBar.jsx'
import { ATTRIBUTE_LABELS, labelFor } from '../labels.js'
import { ALL_RARITIES, matchesRarity, rarityOptions } from '../rarity.js'
import { withArticle } from '../text.js'
import NotFoundPage from './NotFoundPage.jsx'
import './CategoryPage.css'

// Liste d'une catégorie. Une seule page pour toutes : textes, filtres et cartes viennent de l'API,
// jamais d'un nom de catégorie écrit dans le code.
function CategoryPage() {
  const game = useOutletContext()
  const { category: categorySlug } = useParams()
  // le jeu connaît déjà ses catégories : pas besoin de l'API pour une 404
  const category = game.categories.find((item) => item.slug === categorySlug)

  if (!category) {
    return <NotFoundPage />
  }

  // key : changer de catégorie remet recherche et filtres à zéro
  return <CategoryList key={category.slug} game={game} category={category} />
}

function CategoryList({ game, category }) {
  const { data: entries, error, loading } = useApiData(entriesPath(game.slug, category.slug))
  // filters : une valeur par attribut, { element: 'ignis', role: null }
  const [query, setQuery] = useState('')
  const [rarity, setRarity] = useState(ALL_RARITIES)
  const [selected, setSelected] = useState({})

  const itemName = category.itemName ?? category.name.toLowerCase()
  const pluralName = category.name.toLowerCase()

  function resetFilters() {
    setQuery('')
    setRarity(ALL_RARITIES)
    setSelected({})
  }

  // Pas de bouton "All" ici : recliquer sur le bouton choisi le désélectionne
  function toggleFilter(attribute, value) {
    setSelected({ ...selected, [attribute]: selected[attribute] === value ? null : value })
  }

  return (
    <>
      <title>{`${category.name} - ${game.name} - Gamebase`}</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: game.name, to: `/${game.slug}` }, { label: category.name }]} />
      <PageHero eyebrow={game.name} title={category.name} intro={category.intro} banner={game.banner} />

      <div className="page-content page-content--compact">
        <section className="list-section" aria-label={category.name}>
          {/* place réservée : la page ne saute pas */}
          {loading && <p className="list-status loading-space">Loading…</p>}
          {error && <p className="list-status">Could not load this list. Please try again later.</p>}
          {entries && (
            <EntryList
              game={game}
              category={category}
              entries={entries}
              query={query}
              rarity={rarity}
              selected={selected}
              itemName={itemName}
              pluralName={pluralName}
              onQueryChange={setQuery}
              onRarityChange={setRarity}
              onFilterChange={toggleFilter}
              onReset={resetFilters}
            />
          )}
        </section>

        <CommunityStrip gameName={game.name} />
      </div>
    </>
  )
}

function EntryList({
  game, category, entries, query, rarity, selected, itemName, pluralName,
  onQueryChange, onRarityChange, onFilterChange, onReset,
}) {
  const rarityButtons = rarityOptions(entries)

  // un groupe à une seule valeur ne servirait à rien
  const filterGroups = category.filters
    .map((filter) => ({ filter, options: filterOptions(game, filter, entries) }))
    .filter((group) => group.options.length >= 2)
  const hasFilters = rarityButtons || filterGroups.length > 0

  // Filtrage dans le navigateur : la liste est courte
  const search = query.trim().toLowerCase()
  const shown = entries.filter((entry) =>
    matchesRarity(entry, rarity) &&
    // un filtre à null est ignoré
    category.filters.every((filter) =>
      !selected[filter.attribute] || entry.attributes[filter.attribute] === selected[filter.attribute]) &&
    (!search || entry.name.toLowerCase().includes(search)))
  const isFiltered = query !== '' || rarity !== ALL_RARITIES || Object.values(selected).some(Boolean)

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
        {hasFilters && (
          <div className="toolbar__filters">
            {rarityButtons && (
              <FilterGroup label="Rarity" options={rarityButtons} value={rarity} onChange={onRarityChange} />
            )}
            {filterGroups.map(({ filter, options }) => (
              <FilterGroup
                key={filter.attribute}
                label={filter.label}
                options={options}
                value={selected[filter.attribute]}
                onChange={(value) => onFilterChange(filter.attribute, value)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="results-bar">
        {/* annonce le nouveau nombre quand on filtre */}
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
        // forme des cartes : colonne card_style
        <div className={`entry-grid entry-grid--${category.cardStyle}`}>
          {shown.map((entry) => (
            <EntryItem key={entry.slug} game={game} category={category} entry={entry} />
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

// Une option par valeur présente dans les fiches : un nouvel élément apparaît sans toucher au code.
function filterOptions(game, filter, entries) {
  const labels = ATTRIBUTE_LABELS[filter.attribute] ?? {}
  const values = new Set(entries
    .map((entry) => entry.attributes[filter.attribute])
    .filter((value) => typeof value === 'string'))
  // ordre de labels.js, puis les inconnues par ordre alphabétique
  const known = Object.keys(labels).filter((value) => values.has(value))
  const unknown = [...values].filter((value) => !Object.hasOwn(labels, value)).sort()

  return [...known, ...unknown].map((value) => ({
    value,
    label: labelFor(labels, value),
    // sans dossier d'icônes, le bouton affiche son texte
    icon: filter.iconFolder ? `/images/${game.slug}/${filter.iconFolder}/${value}.webp` : undefined,
  }))
}

function EntryItem({ game, category, entry }) {
  // pas de lien sans page détaillée
  const to = category.hasDetails ? `/${game.slug}/${category.slug}/${entry.slug}` : undefined
  const name = entry.shortName ?? entry.name

  if (category.cardStyle === 'tile') {
    // seule langue de la V1
    return <EntryTile to={to} name={name} image={entry.image} summary={entry.attributes.summary?.en} />
  }
  return (
    <EntryCard
      to={to}
      name={name}
      // l'image card si elle existe
      image={entry.attributes.images?.card ?? entry.image}
      rarity={entry.rarity}
      contain={category.cardStyle === 'contain'}
      portrait={category.cardStyle === 'portrait'}
    />
  )
}

export default CategoryPage
