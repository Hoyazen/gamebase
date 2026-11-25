import DetailSection from '../components/DetailSection.jsx'
import LevelStats from '../components/LevelStats.jsx'
import PsycheCard from '../components/PsycheCard.jsx'
import SkillCard from '../components/SkillCard.jsx'
import StatGrid from '../components/StatGrid.jsx'
import './CharacterProfile.css'

// Contenu de l'onglet "Profile" d'un personnage (maquette Cinderella) :
// stats par niveau, compétences, bonus, psyches et artwork.
// Props :
//   entry : la fiche renvoyée par l'API (nom, et data = contenu MongoDB)
// Comme sur les autres fiches, chaque section n'est affichée que si ses données existent.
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
          // Le niveau des multiplicateurs vient des données ; sans lui, le sous-titre est plus court
          subtitle={data.skillLevel ? `Short summaries · multipliers at skill level ${data.skillLevel}` : 'Short summaries'}
        >
          <div className="character-profile__skills">
            {skills.map((skill) => <SkillCard key={skill.type} skill={skill} />)}
          </div>
        </DetailSection>
      )}

      {/* Les bonus ont la forme { stat, value } de StatGrid : on le réutilise en colonnes souples */}
      {data.bonuses?.length > 0 && (
        <DetailSection id="bonuses" title="Bonuses" subtitle="Stat bonuses from Minor Nodes">
          <StatGrid stats={data.bonuses} fluid />
        </DetailSection>
      )}

      {psyches.length > 0 && (
        // "P1 to P6" : du premier au dernier niveau donné dans les données
        <DetailSection id="psyches" title="Psyches" subtitle={`P${psyches[0].level} to P${psyches.at(-1).level}`}>
          <div className="character-profile__psyches">
            {psyches.map((psyche) => <PsycheCard key={psyche.level} psyche={psyche} />)}
          </div>
        </DetailSection>
      )}

      {data.images?.full && (
        <DetailSection id="artwork" title="Artwork" subtitle="Full splash art">
          <div className="panel character-profile__artwork">
            {/* Ici l'image est le contenu de la section (pas une décoration) : elle a un texte alternatif */}
            <img src={data.images.full} alt={`${entry.name} full splash art`} className="character-profile__artwork-img" />
          </div>
        </DetailSection>
      )}
    </>
  )
}

export default CharacterProfile
