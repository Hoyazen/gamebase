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

// Page Tier list d'un jeu (/silver-palace/tier-list), maquette SilverPalaceTierList.
// Le jeu est déjà chargé par GameLayout, qui le donne avec <Outlet context={game} />.
function TierListPage() {
  const game = useOutletContext()

  // Le jeu sait déjà s'il a une tier list (hasTierList) : inutile d'appeler l'API pour obtenir un 404
  if (!game.hasTierList) {
    return <NotFoundPage />
  }
  // key : changer de jeu recrée la page, ce qui remet le filtre « Highlight » à zéro
  return <TierListContent key={game.slug} game={game} />
}

function TierListContent({ game }) {
  const { data: tierList, error, loading } = useApiData(tierListPath(game.slug))
  // Rareté mise en avant ; les autres cartes sont pâlies, pas cachées (comme la maquette)
  const [rarity, setRarity] = useState(ALL_RARITIES)

  // Cas rare : le jeu avait une tier list au chargement du jeu, mais elle a disparu depuis
  if (error?.status === 404) {
    return <NotFoundPage />
  }

  // Le titre vient des données ; « Tier list » le temps du chargement, comme le lien de la sidebar
  const title = tierList?.title ?? 'Tier list'

  return (
    <>
      <title>{`${title} – ${game.name} – Gamebase`}</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: game.name, to: `/${game.slug}` }, { label: title }]} />

      {/* loading-space : la place est réservée pendant le chargement, la page ne saute pas (global.css) */}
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

// Le filtre « Highlight », la date de mise à jour et les lignes des tiers
function TierListSection({ game, tierList, rarity, onRarityChange }) {
  // flatMap : toutes les fiches de tous les tiers dans une seule liste, pour connaître les raretés présentes
  const allEntries = tierList.tiers.flatMap((tier) => tier.entries)
  const highlightOptions = rarityOptions(allEntries)

  return (
    <section className="tier-list-section" aria-label={tierList.title}>
      <div className="tier-toolbar">
        {/* Caché s'il y a moins de deux raretés : il ne mettrait rien en avant */}
        {highlightOptions && (
          <FilterGroup label="Highlight" options={highlightOptions} value={rarity} onChange={onRarityChange} />
        )}
        <span className="tier-updated">
          {/* <time dateTime> : la date lisible par les machines (moteurs de recherche), en plus du texte affiché */}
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

// Une carte de la tier list
function TierEntry({ game, entry, dimmed }) {
  // La catégorie de la fiche est dans les données (entry.category), pas écrite dans le code.
  // Pas de lien si la catégorie n'a pas de pages détaillées (colonne has_details), comme dans les listes.
  const category = game.categories.find((item) => item.slug === entry.category)
  const to = category?.hasDetails ? `/${game.slug}/${entry.category}/${entry.slug}` : undefined

  return (
    <EntryCard
      to={to}
      name={entry.shortName ?? entry.name}
      // L'image "card" (data.images.card des personnages) si la fiche en a une, sinon l'image de la fiche
      image={entry.attributes.images?.card ?? entry.image}
      rarity={entry.rarity}
      small
      dimmed={dimmed}
    />
  )
}

// « How we rank » : une carte par tier décrit. Les tiers sans libellé n'ont rien à expliquer.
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
