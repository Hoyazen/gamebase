import './TierRow.css'

// Ligne de tier list. La lettre est un h2 (navigation par titres), lue « SSS tier ».
function TierRow({ tier, children }) {
  return (
    <section className={`tier-row tier--${tier.toLowerCase()}`}>
      <h2 className="tier-row__label tier-swatch" aria-label={`${tier} tier`}>
        <span className="tier-row__letter">{tier}</span>
      </h2>
      <ul className="tier-row__entries">{children}</ul>
    </section>
  )
}

export default TierRow
