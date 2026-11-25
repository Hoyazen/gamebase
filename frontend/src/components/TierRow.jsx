import './TierRow.css'

// Une ligne de la tier list : la lettre du tier en couleur à gauche, les cartes à droite.
// Props :
//   tier     : la lettre ("SSS"), qui choisit aussi la couleur (classe tier--sss, global.css)
//   children : les cartes du tier, chacune dans un <li>
// La lettre est un titre h2 : les lecteurs d'écran peuvent passer d'un tier à l'autre.
// aria-label remplace le texte lu par les lecteurs d'écran : « SSS tier », plus clair que « SSS » seul.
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
