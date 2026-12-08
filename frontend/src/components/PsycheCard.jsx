import './PsycheCard.css'

function PsycheCard({ psyche }) {
  return (
    <article className="psyche-card">
      <span className="psyche-card__level">P{psyche.level}</span>
      <h3 className="psyche-card__name">{psyche.name?.en}</h3>
      {psyche.description?.en && <p className="psyche-card__desc">{psyche.description.en}</p>}
    </article>
  )
}

export default PsycheCard
