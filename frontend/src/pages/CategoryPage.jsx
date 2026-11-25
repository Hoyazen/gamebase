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
import { withArticle } from '../text.js'
import NotFoundPage from './NotFoundPage.jsx'
import './CategoryPage.css'

// Page de liste d'une catégorie (/silver-palace/weapons, ...), maquettes SilverPalaceWeapons,
// SilverPalaceArtefacts, SilverPalaceEpiphanies, SilverPalaceCatalysts et SilverPalaceCharacters.
// Une seule page pour toutes les catégories : les textes, les filtres et la forme des cartes viennent
// de la catégorie (API), jamais d'un nom de catégorie écrit dans le code.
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
  // État de la page : le texte recherché, la rareté choisie, et la valeur choisie pour chaque
  // filtre de la catégorie, rangée sous le nom de son attribut : { element: 'ignis', role: null }
  const [query, setQuery] = useState('')
  const [rarity, setRarity] = useState(ALL)
  const [selected, setSelected] = useState({})

  // Nom d'une fiche au singulier ("weapon") et au pluriel ("weapons"), pour les textes de la page
  const itemName = category.itemName ?? category.name.toLowerCase()
  const pluralName = category.name.toLowerCase()

  function resetFilters() {
    setQuery('')
    setRarity(ALL)
    setSelected({})
  }

  // Comme dans la maquette, ces filtres n'ont pas de bouton "All" : cliquer une deuxième fois
  // sur le bouton sélectionné le désélectionne (null = pas de filtre sur cet attribut).
  function toggleFilter(attribute, value) {
    setSelected({ ...selected, [attribute]: selected[attribute] === value ? null : value })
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

// Recherche, filtres, compteur et grille, une fois les fiches chargées
function EntryList({
  game, category, entries, query, rarity, selected, itemName, pluralName,
  onQueryChange, onRarityChange, onFilterChange, onReset,
}) {
  // Raretés présentes dans la liste, de la plus haute à la plus basse (5, 4, 3).
  // new Set retire les doublons ; les fiches sans rareté sont ignorées.
  const rarities = [...new Set(entries.map((entry) => entry.rarity).filter((value) => value != null))]
    .sort((a, b) => b - a)
  // Le filtre n'a d'intérêt que s'il y a au moins deux raretés différentes (comme la maquette)
  const rarityOptions = rarities.length >= 2
    ? [{ value: ALL, label: 'All' }, ...rarities.map((value) => ({ value: String(value), label: `${value}★` }))]
    : null

  // Les filtres de la catégorie (table category_filters, renvoyés par l'API), avec leurs boutons.
  // Comme pour la rareté, un groupe qui n'a qu'une seule valeur ne servirait à rien : il est caché.
  const filterGroups = category.filters
    .map((filter) => ({ filter, options: filterOptions(game, filter, entries) }))
    .filter((group) => group.options.length >= 2)
  const hasFilters = rarityOptions || filterGroups.length > 0

  // Filtrage dans le navigateur : la liste est courte, c'est instantané et sans appel à l'API.
  // Tous les filtres se combinent. La recherche ignore les majuscules et les espaces autour du texte.
  const search = query.trim().toLowerCase()
  const shown = entries.filter((entry) =>
    (rarity === ALL || String(entry.rarity) === rarity) &&
    // every : la fiche doit correspondre à chaque filtre choisi (un filtre à null est ignoré)
    category.filters.every((filter) =>
      !selected[filter.attribute] || entry.attributes[filter.attribute] === selected[filter.attribute]) &&
    (!search || entry.name.toLowerCase().includes(search)))
  const isFiltered = query !== '' || rarity !== ALL || Object.values(selected).some(Boolean)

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
            {rarityOptions && (
              <FilterGroup label="Rarity" options={rarityOptions} value={rarity} onChange={onRarityChange} />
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
        // La forme des cartes vient de la catégorie (API, colonne card_style) : "card", "contain", "tile" ou "portrait".
        // La grille a une classe de plus pour adapter la largeur des colonnes (voir CategoryPage.css).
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

// Les boutons d'un filtre : une option par valeur présente dans les fiches de la liste.
// Les valeurs viennent des données (attributes), pas d'une liste écrite dans le code : un nouvel
// élément apparaît dès qu'une fiche l'utilise.
function filterOptions(game, filter, entries) {
  const labels = ATTRIBUTE_LABELS[filter.attribute] ?? {}
  // new Set retire les doublons ; les fiches sans cette valeur sont ignorées
  const values = new Set(entries
    .map((entry) => entry.attributes[filter.attribute])
    .filter((value) => typeof value === 'string'))
  // Ordre : celui de labels.js (le même que la maquette), puis les valeurs sans libellé
  // par ordre alphabétique
  const known = Object.keys(labels).filter((value) => values.has(value))
  const unknown = [...values].filter((value) => !Object.hasOwn(labels, value)).sort()

  return [...known, ...unknown].map((value) => ({
    value,
    label: labelFor(labels, value),
    // Icône : /images/<jeu>/<dossier du filtre>/<valeur>.webp (ex. .../elements/ignis.webp).
    // Sans dossier d'icônes (icon_folder vide), le bouton affiche son texte.
    icon: filter.iconFolder ? `/images/${game.slug}/${filter.iconFolder}/${value}.webp` : undefined,
  }))
}

// Une fiche de la grille, avec la carte qui correspond aux réglages de sa catégorie
function EntryItem({ game, category, entry }) {
  // Pas de lien si les fiches de la catégorie n'ont pas de page détaillée (colonne has_details)
  const to = category.hasDetails ? `/${game.slug}/${category.slug}/${entry.slug}` : undefined
  // Le nom court s'il existe ("Bloodbath"), sinon le nom complet
  const name = entry.shortName ?? entry.name

  if (category.cardStyle === 'tile') {
    // summary est un texte traduit { en: "…" } : on affiche l'anglais (seule langue de la V1)
    return <EntryTile to={to} name={name} image={entry.image} summary={entry.attributes.summary?.en} />
  }
  return (
    <EntryCard
      to={to}
      name={name}
      // L'image "card" (data.images.card des personnages) si la fiche en a une, sinon l'image
      // de la fiche. ?. : pas d'erreur quand la fiche n'a pas d'images.
      image={entry.attributes.images?.card ?? entry.image}
      rarity={entry.rarity}
      contain={category.cardStyle === 'contain'}
      portrait={category.cardStyle === 'portrait'}
    />
  )
}

export default CategoryPage
