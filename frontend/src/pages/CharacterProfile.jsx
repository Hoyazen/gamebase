import DetailSection from '../components/DetailSection.jsx'
import LevelStats from '../components/LevelStats.jsx'
import PsycheCard from '../components/PsycheCard.jsx'
import SkillCard from '../components/SkillCard.jsx'
import StatGrid from '../components/StatGrid.jsx'
import { FULL_IMAGE_ORIGINAL_WIDTH, fullImageSrcSet } from '../imageFiles.js'
import './CharacterProfile.css'

// Onglet Profile : stats, compétences, bonus, psyches et artwork, si les données existent.
function CharacterProfile({ entry }) {
  const data = entry.data ?? {}
  const skills = data.skills ?? []
  const psyches = data.psyches ?? []

  return (
    <>
      {data.levels?.length > 0 && data.levelStats?.length > 0 && (
        <LevelStats levels={data.levels} stats={data.levelStats} />
      )}

      {skills.length > 0 && (
        <DetailSection
          id="skills"
          title="Skills"
          subtitle={data.skillLevel ? `Short summaries · multipliers at skill level ${data.skillLevel}` : 'Short summaries'}
        >
          <div className="character-profile__skills">
            {skills.map((skill) => <SkillCard key={skill.type} skill={skill} />)}
          </div>
        </DetailSection>
      )}

      {/* bonus au format { stat, value } : on réutilise StatGrid */}
      {data.bonuses?.length > 0 && (
        <DetailSection id="bonuses" title="Bonuses" subtitle="Stat bonuses from Minor Nodes">
          <StatGrid stats={data.bonuses} fluid />
        </DetailSection>
      )}

      {psyches.length > 0 && (
        <DetailSection id="psyches" title="Psyches" subtitle={`P${psyches[0].level} to P${psyches.at(-1).level}`}>
          <div className="character-profile__psyches">
            {psyches.map((psyche) => <PsycheCard key={psyche.level} psyche={psyche} />)}
          </div>
        </DetailSection>
      )}

      {data.images?.full && (
        <DetailSection id="artwork" title="Artwork" subtitle="Full splash art">
          <div className="panel character-profile__artwork">
            {/* Contenu de la section, donc un vrai alt. srcset + sizes : le navigateur prend le plus petit fichier suffisant.
                width/height réservent la place ; lazy car la section est en bas. */}
            <img
              src={data.images.full}
              srcSet={fullImageSrcSet(data.images.full)}
              sizes="(max-width: 960px) calc(100vw - 64px), 900px"
              width={FULL_IMAGE_ORIGINAL_WIDTH}
              height={FULL_IMAGE_ORIGINAL_WIDTH}
              loading="lazy"
              alt={`${entry.name} full splash art`}
              className="character-profile__artwork-img"
            />
          </div>
        </DetailSection>
      )}
    </>
  )
}

export default CharacterProfile
