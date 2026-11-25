import { useState } from 'react'
import { entriesPath } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import AnchorSlider from '../components/AnchorSlider.jsx'
import CommunityStrip from '../components/CommunityStrip.jsx'
import DetailSection from '../components/DetailSection.jsx'
import EntryHero from '../components/EntryHero.jsx'
import Note from '../components/Note.jsx'
import RarityBadge from '../components/RarityBadge.jsx'
import RelatedEntries from '../components/RelatedEntries.jsx'
import StatGrid from '../components/StatGrid.jsx'
import TagBadge from '../components/TagBadge.jsx'
import { IDENTITY_LABELS, labelFor } from '../labels.js'
import './WeaponDetail.css'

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
  // "weapon" -> "Weapon"
  const typeLabel = itemName.charAt(0).toUpperCase() + itemName.slice(1)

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
        image={entry.image}
        tags={tags}
        meta={<span><span className="weapon__meta-label">Type</span> <strong>{typeLabel}</strong></span>}
      />

      <div className="page-content page-content--compact">
        {game.notice && <Note>{game.notice}</Note>}

        {data.stats?.length > 0 && (
          <DetailSection id="stats" title="Stats" subtitle="Final stats">
            <StatGrid stats={data.stats} />
          </DetailSection>
        )}

        {data.effect?.refinements?.length > 0 && <WeaponEffect effect={data.effect} />}

        {data.lore?.en && (
          <DetailSection id="lore" title="Lore">
            <div className="panel weapon__lore">
              <p className="weapon__lore-text">{data.lore.en}</p>
            </div>
          </DetailSection>
        )}

        {/* Pas encore de lien entre armes et personnages dans les données : message de la maquette */}
        <DetailSection id="used-by" title="Used by">
          <div className="panel weapon__soon">
            {`Characters that use this ${itemName} will be listed here soon.`}
          </div>
        </DetailSection>

        {data.identity && <RelatedWeapons game={game} category={category} weapon={entry} identity={data.identity} />}

        <CommunityStrip gameName={game.name} />
      </div>
    </>
  )
}

// Section "Related weapons" : les autres armes de la même identité ("Other Saviour weapons").
// Elle charge la liste des armes (une requête), qui contient l'identité de chacune dans attributes.
// La section est cachée tant que la liste n'est pas arrivée, en cas d'erreur, et s'il n'y a aucune
// autre arme de cette identité : c'est un bloc secondaire, il ne doit pas gêner le reste de la fiche.
function RelatedWeapons({ game, category, weapon, identity }) {
  const { data: weapons } = useApiData(entriesPath(game.slug, category.slug))

  // L'ordre de l'API (rareté décroissante, puis nom) est gardé par filter
  const related = (weapons ?? []).filter((item) =>
    item.slug !== weapon.slug && item.attributes?.identity === identity)

  if (related.length === 0) {
    return null
  }

  return (
    <DetailSection
      id="related"
      title={`Related ${category.name.toLowerCase()}`}
      subtitle={`Other ${labelFor(IDENTITY_LABELS, identity)} ${category.name.toLowerCase()}`}
    >
      <RelatedEntries entries={related} linkTo={(item) => `/${game.slug}/${category.slug}/${item.slug}`} />
    </DetailSection>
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

  return (
    <DetailSection id="effect" title="Effect" subtitle={`Refinement R1 to R${refinements.length}`}>
      <div className="panel weapon__effect">
        <div className="weapon__slider">
          <AnchorSlider
            label="Refinement"
            steps={steps}
            index={index}
            onChange={setIndex}
            value={<strong>{steps[index]}</strong>}
          />
        </div>
        {effect.name?.en && <span className="weapon__effect-name">{effect.name.en}</span>}
        {/* Texte simple pour l'instant : les chiffres ne sont pas colorés comme dans la maquette */}
        <p className="weapon__effect-text">{refinements[index].en}</p>
      </div>
    </DetailSection>
  )
}

export default WeaponDetail
