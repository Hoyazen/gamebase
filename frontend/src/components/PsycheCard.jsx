import './PsycheCard.css'

// Une psyche de personnage : son numéro ("P1"), son nom et son effet.
// Props :
//   psyche : { level: 1, name: { en }, description: { en } } (forme du document MongoDB)
function PsycheCard({ psyche }) {
  return (
    <article className="psyche-card">
      <span className="psyche-card__level">P{psyche.level}</span>
      {/* h3 : chaque psyche est un sous-titre de la section "Psyches" (h2) */}
      <h3 className="psyche-card__name">{psyche.name?.en}</h3>
      {psyche.description?.en && <p className="psyche-card__desc">{psyche.description.en}</p>}
    </article>
  )
}

export default PsycheCard
