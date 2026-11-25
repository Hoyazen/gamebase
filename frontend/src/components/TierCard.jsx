import './TierCard.css'

// Carte d'un tier dans « How we rank » : la lettre en couleur, le libellé et la description.
// Props :
//   tier        : la lettre ("SSS"), qui choisit aussi la couleur (classe tier--sss, global.css)
//   label       : le libellé ("Top of the meta")
//   description : le texte d'explication, facultatif
function TierCard({ tier, label, description }) {
  return (
    <div className={`tier-card tier--${tier.toLowerCase()}`}>
      <div className="tier-card__head">
        {/* Décoratif pour les lecteurs d'écran : la lettre est relue dans le titre juste à côté */}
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
