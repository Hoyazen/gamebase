import { SKILL_TYPES } from '../labels.js'
import './SkillCard.css'

// Une compétence de personnage : carré avec l'abréviation du type ("ATK"), type, nom,
// description et multiplicateurs ("5th hit 338.73%").
// Props :
//   skill : { type: "basic-attack", name: { en }, description: { en }, multipliers: [{ label: { en }, value }] }
//           (forme du document MongoDB)
function SkillCard({ skill }) {
  // Type inconnu de labels.js : le slug est affiché tel quel, et ses 3 premières lettres dans le carré
  const type = SKILL_TYPES[skill.type] ?? { label: skill.type, abbr: skill.type.slice(0, 3).toUpperCase() }
  const multipliers = skill.multipliers ?? []

  return (
    <article className="skill-card">
      {/* Décoratif : le type est déjà écrit en entier juste à côté */}
      <div className="skill-card__icon" aria-hidden="true">{type.abbr}</div>
      <div className="skill-card__body">
        <span className="skill-card__type">{type.label}</span>
        {/* h3 : chaque compétence est un sous-titre de la section "Skills" (h2) */}
        <h3 className="skill-card__name">{skill.name?.en}</h3>
        {skill.description?.en && <p className="skill-card__desc">{skill.description.en}</p>}
        {/* Pas de liste vide : le passif n'a pas de multiplicateur */}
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
