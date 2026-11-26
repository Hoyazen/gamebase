import { useState } from 'react'
import ComingSoon from '../components/ComingSoon.jsx'
import CommunityStrip from '../components/CommunityStrip.jsx'
import EntryHero from '../components/EntryHero.jsx'
import FavoriteButton from '../components/FavoriteButton.jsx'
import Note from '../components/Note.jsx'
import RarityBadge from '../components/RarityBadge.jsx'
import TagBadge from '../components/TagBadge.jsx'
import Tabs, { TabPanel } from '../components/Tabs.jsx'
import { ATTRIBUTE_LABELS, IDENTITY_LABELS, labelFor } from '../labels.js'
import { capitalize } from '../text.js'
import CharacterProfile from './CharacterProfile.jsx'

// Les onglets de la fiche, dans l'ordre de la maquette
const TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'review', label: 'Review' },
  { id: 'build', label: 'Build' },
  { id: 'teams', label: 'Teams & Synergies' },
]

// Fiche d'un personnage, maquette SilverPalaceCinderella.dc.html. Affichée par EntryPage.
// Mêmes props que WeaponDetail (game, category, entry).
// L'onglet Profile est dans CharacterProfile ; les autres onglets affichent ComingSoon.
function CharacterDetail({ game, category, entry }) {
  const data = entry.data ?? {}
  const itemName = category.itemName ?? category.name.toLowerCase()
  // Onglet choisi : la fiche s'ouvre sur Profile, comme la maquette.
  // EntryPage recrée cette page à chaque changement de fiche (key), ce qui revient à Profile.
  const [tab, setTab] = useState('profile')

  const tags = (
    <>
      {entry.rarity && <RarityBadge rarity={entry.rarity} />}
      {/* Élément et rôle : les mêmes attributs que les filtres de la liste (table category_filters).
          Le dossier des icônes vient de la base ("elements"), il n'est pas écrit ici. */}
      {category.filters.map((filter) => {
        const value = data[filter.attribute]
        if (!value) return null
        return (
          <TagBadge
            key={filter.attribute}
            label={labelFor(ATTRIBUTE_LABELS[filter.attribute] ?? {}, value)}
            icon={filter.iconFolder ? `/images/${game.slug}/${filter.iconFolder}/${value}.webp` : undefined}
          />
        )
      })}
      {/* Identité : même badge que sur la fiche d'une arme */}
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
        // Le vrai nom du personnage ("Ashley"), à part du nom de la fiche qui reste sur les cartes
        subtitle={data.alias?.en}
        // L'image verticale "card" ; pas d'image si elle n'existe pas encore (l'icône serait déformée)
        image={data.images?.card}
        imageStyle="portrait"
        tags={tags}
        meta={<span><span className="entry-hero__meta-label">Type</span> <strong>{capitalize(itemName)}</strong></span>}
      >
        <Tabs label="Character sections" tabs={TABS} selected={tab} onChange={setTab} idPrefix="character" />
      </EntryHero>

      <div className="page-content page-content--compact">
        {game.notice && <Note>{game.notice}</Note>}

        {/* Contenu de l'onglet choisi. Review, Build et Teams n'ont pas encore de données :
            un cadre « coming soon » les remplace (textes de la maquette). */}
        <TabPanel idPrefix="character" id={tab}>
          {tab === 'profile' && <CharacterProfile entry={entry} />}
          {tab === 'review' && (
            <ComingSoon title="Review coming soon">
              A full review of {entry.name}, with strengths and weaknesses, will be added once we have spent more time with the game.
            </ComingSoon>
          )}
          {tab === 'build' && (
            <ComingSoon title="Build coming soon">
              Recommended weapon, epiphany and artefacts will be added once we have spent more time with the game.
            </ComingSoon>
          )}
          {tab === 'teams' && (
            <ComingSoon title="Teams & synergies coming soon">
              Best teammates and team compositions for {entry.name} will be added here.
            </ComingSoon>
          )}
        </TabPanel>

        <CommunityStrip gameName={game.name} />
      </div>
    </>
  )
}

export default CharacterDetail
