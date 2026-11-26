import { useState } from 'react'
import AnchorSlider from '../components/AnchorSlider.jsx'
import CommunityStrip from '../components/CommunityStrip.jsx'
import DetailSection from '../components/DetailSection.jsx'
import EffectPanel from '../components/EffectPanel.jsx'
import EntryHero from '../components/EntryHero.jsx'
import FavoriteButton from '../components/FavoriteButton.jsx'
import LoreSection from '../components/LoreSection.jsx'
import Note from '../components/Note.jsx'
import RarityBadge from '../components/RarityBadge.jsx'
import RelatedSection from '../components/RelatedSection.jsx'
import StatGrid from '../components/StatGrid.jsx'
import TagBadge from '../components/TagBadge.jsx'
import UsedBySection from '../components/UsedBySection.jsx'
import { IDENTITY_LABELS, labelFor } from '../labels.js'
import { capitalize } from '../text.js'

// Fiche d'une arme, maquette SilverPalaceBloodbath.dc.html. Affichée par EntryPage.
// Props :
//   game     : le jeu (nom, slug, avertissement "notice")
//   category : la catégorie (nom, nom d'une fiche au singulier)
//   entry    : la fiche renvoyée par l'API, avec data (contenu MongoDB)
// Chaque section n'est affichée que si ses données existent : une arme dont le détail
// n'est pas encore rempli affiche quand même son en-tête.
function WeaponDetail({ game, category, entry }) {
  const data = entry.data ?? {}
  const itemName = category.itemName ?? category.name.toLowerCase()

  const tags = (
    <>
      {entry.rarity && <RarityBadge rarity={entry.rarity} />}
      {data.identity && (
        <TagBadge
          label={labelFor(IDENTITY_LABELS, data.identity)}
          icon={`/images/${game.slug}/identities/${data.identity}.webp`}
        />
      )}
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
        tags={tags}
        meta={<span><span className="entry-hero__meta-label">Type</span> <strong>{capitalize(itemName)}</strong></span>}
      />

      <div className="page-content page-content--compact">
        {game.notice && <Note>{game.notice}</Note>}

        {data.stats?.length > 0 && (
          <DetailSection id="stats" title="Stats" subtitle="Final stats">
            <StatGrid stats={data.stats} />
          </DetailSection>
        )}

        {data.effect?.refinements?.length > 0 && <WeaponEffect effect={data.effect} />}

        {data.lore?.en && <LoreSection text={data.lore.en} />}

        <UsedBySection itemName={itemName} />

        {/* "Related weapons" : les autres armes de la même identité ("Other Saviour weapons").
            L'identité de chaque arme est dans le champ attributes de la liste. */}
        {data.identity && (
          <RelatedSection
            game={game}
            category={category}
            entry={entry}
            match={(item) => item.attributes?.identity === data.identity}
            subtitle={`Other ${labelFor(IDENTITY_LABELS, data.identity)} ${category.name.toLowerCase()}`}
          />
        )}

        <CommunityStrip gameName={game.name} />
      </div>
    </>
  )
}

// Section "Effect" : le slider des raffinements et le texte du raffinement choisi.
// Séparée de WeaponDetail parce qu'elle a son propre état (le raffinement choisi).
function WeaponEffect({ effect }) {
  // Index du raffinement choisi : 0 = R1 (comme la maquette, la page s'ouvre sur R1)
  const [index, setIndex] = useState(0)
  const refinements = effect.refinements
  // ["R1", "R2", ...] : autant de points que de textes dans les données
  const steps = refinements.map((_, i) => `R${i + 1}`)

  const slider = (
    <AnchorSlider
      label="Refinement"
      steps={steps}
      index={index}
      onChange={setIndex}
      value={<strong>{steps[index]}</strong>}
    />
  )

  return (
    <DetailSection id="effect" title="Effect" subtitle={`Refinement R1 to R${refinements.length}`}>
      <EffectPanel name={effect.name?.en} text={refinements[index].en} slider={slider} />
    </DetailSection>
  )
}

export default WeaponDetail
