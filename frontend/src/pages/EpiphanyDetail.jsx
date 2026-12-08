import CommunityStrip from '../components/CommunityStrip.jsx'
import DetailSection from '../components/DetailSection.jsx'
import EffectPanel from '../components/EffectPanel.jsx'
import EntryHero from '../components/EntryHero.jsx'
import EntryMeta from '../components/EntryMeta.jsx'
import FavoriteButton from '../components/FavoriteButton.jsx'
import LoreSection from '../components/LoreSection.jsx'
import Note from '../components/Note.jsx'
import RarityBadge from '../components/RarityBadge.jsx'
import RelatedSection from '../components/RelatedSection.jsx'
import StatGrid from '../components/StatGrid.jsx'
import TagBadge from '../components/TagBadge.jsx'
import UsedBySection from '../components/UsedBySection.jsx'
import { capitalize } from '../text.js'

// Fiche d'une epiphany. Pas de slider : les stats sont données à un seul niveau (data.level).
// Chaque section n'apparaît que si ses données existent.
function EpiphanyDetail({ game, category, entry }) {
  const data = entry.data ?? {}
  const itemName = category.itemName ?? category.name.toLowerCase()
  const categoryName = category.name.toLowerCase()

  const tags = (
    <>
      {entry.rarity && <RarityBadge rarity={entry.rarity} />}
      {data.level && <TagBadge label={`Lv. ${data.level}`} />}
    </>
  )

  return (
    <>
      <EntryHero
        backTo={`/${game.slug}/${category.slug}`}
        backLabel={`All ${categoryName}`}
        title={entry.name}
        favorite={<FavoriteButton game={game.slug} category={category.slug} slug={entry.slug} />}
        image={entry.image}
        imageStyle="contain"
        tags={tags}
        meta={<EntryMeta itemName={itemName} updatedAt={entry.updatedAt} />}
      />

      <div className="page-content page-content--compact">
        {game.notice && <Note>{game.notice}</Note>}

        {data.stats?.length > 0 && (
          <DetailSection
            id="stats"
            title="Stats"
            subtitle={data.level ? `${capitalize(itemName)} stats at level ${data.level}` : undefined}
          >
            <StatGrid stats={data.stats} fluid />
          </DetailSection>
        )}

        {/* le nom affiché est celui de l'epiphany (maquette) */}
        {data.effect?.en && (
          <DetailSection id="effect" title="Effect">
            <EffectPanel name={entry.name} text={data.effect.en} />
          </DetailSection>
        )}

        {data.lore?.en && <LoreSection text={data.lore.en} />}

        <UsedBySection itemName={itemName} />

        {/* les autres epiphanies de même rareté (toutes s'il n'y en a pas) */}
        <RelatedSection
          game={game}
          category={category}
          entry={entry}
          match={(item) => !entry.rarity || item.rarity === entry.rarity}
          subtitle={entry.rarity ? `Other ${entry.rarity}★ ${categoryName}` : `Other ${categoryName}`}
          variant="contain"
        />

        <CommunityStrip gameName={game.name} />
      </div>
    </>
  )
}

export default EpiphanyDetail
