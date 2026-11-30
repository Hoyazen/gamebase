import CommunityStrip from '../components/CommunityStrip.jsx'
import DetailSection from '../components/DetailSection.jsx'
import EffectPanel from '../components/EffectPanel.jsx'
import EntryHero from '../components/EntryHero.jsx'
import EntryMeta from '../components/EntryMeta.jsx'
import FavoriteButton from '../components/FavoriteButton.jsx'
import Note from '../components/Note.jsx'
import PieceStats from '../components/PieceStats.jsx'
import RelatedSection from '../components/RelatedSection.jsx'
import TagBadge from '../components/TagBadge.jsx'
import UsedBySection from '../components/UsedBySection.jsx'
import { capitalize } from '../text.js'

// Fiche d'un set d'artefacts, maquette SilverPalaceCityGrime.dc.html. Affichée par EntryPage.
// Mêmes props que WeaponDetail (game, category, entry).
// Un artefact n'a pas de rareté : pas de badge de rareté, et les autres sets sont tous proposés.
// Chaque section n'est affichée que si ses données existent.
function ArtefactDetail({ game, category, entry }) {
  const data = entry.data ?? {}
  const itemName = category.itemName ?? category.name.toLowerCase()

  const tags = (
    <>
      {/* "Artefact set" */}
      <TagBadge label={`${capitalize(itemName)} set`} />
      {data.pieces && <TagBadge label={`${data.pieces} pieces`} />}
    </>
  )

  return (
    <>
      <EntryHero
        backTo={`/${game.slug}/${category.slug}`}
        backLabel={`All ${category.name.toLowerCase()}`}
        title={entry.name}
        favorite={<FavoriteButton game={game.slug} category={category.slug} slug={entry.slug} />}
        image={entry.image}
        imageStyle="icon"
        tags={tags}
        meta={<EntryMeta itemName={itemName} updatedAt={entry.updatedAt} />}
      />

      <div className="page-content page-content--compact">
        {game.notice && <Note>{game.notice}</Note>}

        {/* Le nom affiché au-dessus du texte est celui du set (maquette) */}
        {data.setEffect?.en && (
          <DetailSection id="set-effect" title="Set effect">
            <EffectPanel name={entry.name} text={data.setEffect.en} />
          </DetailSection>
        )}

        {data.levels?.length > 0 && data.pieceStats?.length > 0 && (
          <PieceStats levels={data.levels} pieces={data.pieceStats} />
        )}

        <UsedBySection itemName="set" />

        {/* "Related artefacts" : tous les autres sets ("Other artefact sets") */}
        <RelatedSection
          game={game}
          category={category}
          entry={entry}
          match={() => true}
          subtitle={`Other ${itemName} sets`}
          variant="icon"
        />

        <CommunityStrip gameName={game.name} />
      </div>
    </>
  )
}

export default ArtefactDetail
