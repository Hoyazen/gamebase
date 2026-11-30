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

// Fiche d'une epiphany, maquette SilverPalaceBloodlineFeud.dc.html. Affichée par EntryPage.
// Mêmes props que WeaponDetail (game, category, entry).
// Pas de slider ici, comme dans la maquette : les stats sont données à un seul niveau (data.level).
// Chaque section n'est affichée que si ses données existent.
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
            // "Epiphany stats at level 70", seulement si le niveau est connu
            subtitle={data.level ? `${capitalize(itemName)} stats at level ${data.level}` : undefined}
          >
            <StatGrid stats={data.stats} fluid />
          </DetailSection>
        )}

        {/* Le nom affiché au-dessus du texte est celui de l'epiphany (maquette) */}
        {data.effect?.en && (
          <DetailSection id="effect" title="Effect">
            <EffectPanel name={entry.name} text={data.effect.en} />
          </DetailSection>
        )}

        {data.lore?.en && <LoreSection text={data.lore.en} />}

        <UsedBySection itemName={itemName} />

        {/* "Related epiphanies" : les autres epiphanies de la même rareté ("Other 5★ epiphanies").
            Sans rareté, toutes les autres epiphanies. */}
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
