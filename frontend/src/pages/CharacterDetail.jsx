import { useState } from 'react'
import ComingSoon from '../components/ComingSoon.jsx'
import CommunityStrip from '../components/CommunityStrip.jsx'
import EntryHero from '../components/EntryHero.jsx'
import EntryMeta from '../components/EntryMeta.jsx'
import FavoriteButton from '../components/FavoriteButton.jsx'
import Note from '../components/Note.jsx'
import RarityBadge from '../components/RarityBadge.jsx'
import TagBadge from '../components/TagBadge.jsx'
import Tabs, { TabPanel } from '../components/Tabs.jsx'
import { ATTRIBUTE_LABELS, IDENTITY_LABELS, labelFor } from '../labels.js'
import CharacterProfile from './CharacterProfile.jsx'

const TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'review', label: 'Review' },
  { id: 'build', label: 'Build' },
  { id: 'teams', label: 'Teams & Synergies' },
]

// Fiche d'un personnage. L'onglet Profile est dans CharacterProfile, les autres sont « coming soon ».
function CharacterDetail({ game, category, entry }) {
  const data = entry.data ?? {}
  const itemName = category.itemName ?? category.name.toLowerCase()
  // Profile au départ ; EntryPage recrée la page à chaque fiche
  const [tab, setTab] = useState('profile')

  const tags = (
    <>
      {entry.rarity && <RarityBadge rarity={entry.rarity} />}
      {/* Mêmes attributs que les filtres de la liste : le dossier des icônes vient de la base */}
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
        // le vrai nom ("Ashley"), à part du nom de la fiche
        subtitle={data.alias?.en}
        // pas d'icône à la place : elle serait déformée
        image={data.images?.card}
        imageStyle="portrait"
        tags={tags}
        meta={<EntryMeta itemName={itemName} updatedAt={entry.updatedAt} />}
      >
        <Tabs label="Character sections" tabs={TABS} selected={tab} onChange={setTab} idPrefix="character" />
      </EntryHero>

      <div className="page-content page-content--compact">
        {game.notice && <Note>{game.notice}</Note>}

        {/* Review, Build et Teams n'ont pas encore de données */}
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
