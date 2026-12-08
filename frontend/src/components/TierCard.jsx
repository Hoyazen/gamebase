import './TierCard.css'

// Carte d'un tier dans « How we rank ». La lettre choisit la couleur (tier--sss…).
function TierCard({ tier, label, description }) {
  return (
    <div className={`tier-card tier--${tier.toLowerCase()}`}>
      <div className="tier-card__head">
        {/* la lettre est relue dans le titre à côté */}
        <span className="tier-card__letter tier-swatch" aria-hidden="true">{tier}</span>
        <h3 className="tier-card__label">
          <span className="visually-hidden">{tier} tier: </span>
          {label}
        </h3>
      </div>
      {description && <p className="tier-card__description">{description}</p>}
    </div>
  )
}

export default TierCard
