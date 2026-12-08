import { SKILL_TYPES } from '../labels.js'
import './SkillCard.css'

// Une compétence : abréviation du type, nom, description et multiplicateurs.
function SkillCard({ skill }) {
  // type inconnu : le slug et ses 3 premières lettres
  const type = SKILL_TYPES[skill.type] ?? { label: skill.type, abbr: skill.type.slice(0, 3).toUpperCase() }
  const multipliers = skill.multipliers ?? []

  return (
    <article className="skill-card">
      {/* décoratif : le type est écrit à côté */}
      <div className="skill-card__icon" aria-hidden="true">{type.abbr}</div>
      <div className="skill-card__body">
        <span className="skill-card__type">{type.label}</span>
        <h3 className="skill-card__name">{skill.name?.en}</h3>
        {skill.description?.en && <p className="skill-card__desc">{skill.description.en}</p>}
        {/* le passif n'a pas de multiplicateur */}
        {multipliers.length > 0 && (
          <ul className="skill-card__mults">
            {multipliers.map((item) => (
              <li key={item.label?.en} className="skill-card__mult">
                {item.label?.en} <strong>{item.value}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}

export default SkillCard
