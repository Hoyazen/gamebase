import { useState } from 'react'
import { useOutletContext } from 'react-router'
import { tierListPath } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import CommunityStrip from '../components/CommunityStrip.jsx'
import EntryCard from '../components/EntryCard.jsx'
import FilterGroup from '../components/FilterGroup.jsx'
import PageHero from '../components/PageHero.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import TierCard from '../components/TierCard.jsx'
import TierRow from '../components/TierRow.jsx'
import TopBar from '../components/TopBar.jsx'
import { ALL_RARITIES, matchesRarity, rarityOptions } from '../rarity.js'
import { formatDate } from '../text.js'
import NotFoundPage from './NotFoundPage.jsx'
import './TierListPage.css'

// Tier list d'un jeu. Le jeu vient de GameLayout.
function TierListPage() {
  const game = useOutletContext()

  // pas besoin de l'API pour une 404
  if (!game.hasTierList) {
    return <NotFoundPage />
  }
  // key : changer de jeu remet le filtre à zéro
  return <TierListContent key={game.slug} game={game} />
}

function TierListContent({ game }) {
  const { data: tierList, error, loading } = useApiData(tierListPath(game.slug))
  // les autres cartes sont pâlies, pas cachées
  const [rarity, setRarity] = useState(ALL_RARITIES)

  // tier list disparue depuis le chargement du jeu
  if (error?.status === 404) {
    return <NotFoundPage />
  }

  const title = tierList?.title ?? 'Tier list'

  return (
    <>
      <title>{`${title} - ${game.name} - Gamebase`}</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: game.name, to: `/${game.slug}` }, { label: title }]} />

      {/* place réservée : la page ne saute pas */}
      {loading && <p className="status-message loading-space">Loading…</p>}
      {error && <p className="status-message">Could not load the tier list. Please try again later.</p>}
      {tierList && (
        <>
          <PageHero eyebrow={game.name} title={tierList.title} intro={tierList.intro} banner={game.banner} />
          <div className="page-content page-content--compact">
            <TierListSection game={game} tierList={tierList} rarity={rarity} onRarityChange={setRarity} />
            <HowWeRank tiers={tierList.tiers} />
            <CommunityStrip gameName={game.name} />
          </div>
        </>
      )}
    </>
  )
}

function TierListSection({ game, tierList, rarity, onRarityChange }) {
  const allEntries = tierList.tiers.flatMap((tier) => tier.entries)
  const highlightOptions = rarityOptions(allEntries)

  return (
    <section className="tier-list-section" aria-label={tierList.title}>
      <div className="tier-toolbar">
        {/* caché s'il y a moins de deux raretés */}
        {highlightOptions && (
          <FilterGroup label="Highlight" options={highlightOptions} value={rarity} onChange={onRarityChange} />
        )}
        <span className="tier-updated">
          Last updated <time dateTime={tierList.updatedAt}><strong>{formatDate(tierList.updatedAt)}</strong></time>
          {tierList.patch && <> · Patch <strong>{tierList.patch}</strong></>}
        </span>
      </div>

      <div className="tier-list">
        {tierList.tiers.map((tier) => (
          <TierRow key={tier.tier} tier={tier.tier}>
            {tier.entries.map((entry) => (
              <li key={`${entry.category}/${entry.slug}`}>
                <TierEntry game={game} entry={entry} dimmed={!matchesRarity(entry, rarity)} />
              </li>
            ))}
          </TierRow>
        ))}
      </div>
    </section>
  )
}

function TierEntry({ game, entry, dimmed }) {
  // pas de lien sans page détaillée, comme dans les listes
  const category = game.categories.find((item) => item.slug === entry.category)
  const to = category?.hasDetails ? `/${game.slug}/${entry.category}/${entry.slug}` : undefined

  return (
    <EntryCard
      to={to}
      name={entry.shortName ?? entry.name}
      image={entry.attributes.images?.card ?? entry.image}
      rarity={entry.rarity}
      small
      dimmed={dimmed}
    />
  )
}

// « How we rank » : seulement les tiers qui ont un libellé
function HowWeRank({ tiers }) {
  const described = tiers.filter((tier) => tier.label)
  if (described.length === 0) {
    return null
  }

  return (
    <section className="section">
      <SectionHeading title="How we rank" />
      <div className="tier-card-grid">
        {described.map((tier) => (
          <TierCard key={tier.tier} tier={tier.tier} label={tier.label} description={tier.description} />
        ))}
      </div>
    </section>
  )
}

export default TierListPage
