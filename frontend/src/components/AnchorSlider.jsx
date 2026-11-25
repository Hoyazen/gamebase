import './AnchorSlider.css'

// Slider à points d'ancrage : raffinements R1 à R5 (armes), niveaux des pièces (artefacts)
// et niveaux des stats (personnages).
// Props :
//   label    : le nom du réglage ("Refinement"), affiché et lu par les lecteurs d'écran
//   steps    : le texte de chaque point (["R1", "R2", ...]), dans l'ordre
//   index    : le point choisi (0 pour le premier)
//   onChange : appelée avec le nouvel index quand on déplace le slider
//   value    : ce qui est affiché en haut à droite (<strong>R1</strong>, ou "Level 20/80" pour les niveaux)
//
// Le vrai contrôle est un <input type="range"> invisible posé sur le dessin (comme la maquette) :
// il se manipule à la souris, au doigt et au clavier (flèches), sans code en plus.
// Les points dessinés sont décoratifs (aria-hidden) : l'input donne déjà la valeur.
function AnchorSlider({ label, steps, index, onChange, value }) {
  // Position de chaque point en pourcentage : 0 %, 25 %, 50 %... (0 % s'il n'y a qu'un point)
  const stepSize = steps.length > 1 ? 100 / (steps.length - 1) : 0

  function stepClass(stepIndex) {
    if (stepIndex === index) return 'anchor-slider__dot anchor-slider__dot--current'
    if (stepIndex < index) return 'anchor-slider__dot anchor-slider__dot--passed'
    return 'anchor-slider__dot'
  }

  return (
    <div className="anchor-slider">
      <div className="anchor-slider__head">
        <span className="anchor-slider__label">{label}</span>
        <span className="anchor-slider__value">{value}</span>
      </div>

      <div className="anchor-slider__track">
        {/* L'input est placé avant les points dans le HTML : le CSS peut ainsi entourer le point
            choisi quand l'input a le focus clavier (sélecteur ~, qui ne vise que les éléments suivants). */}
        <input
          type="range"
          className="anchor-slider__input"
          min="0"
          max={steps.length - 1}
          step="1"
          value={index}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-label={label}
          // Annonce "R3" au lieu de "2" (la valeur technique de l'input)
          aria-valuetext={steps[index]}
        />
        <span className="anchor-slider__line" aria-hidden="true" />
        <span className="anchor-slider__fill" style={{ width: `${index * stepSize}%` }} aria-hidden="true" />
        {steps.map((step, stepIndex) => (
          <span key={step} className={stepClass(stepIndex)} style={{ left: `${stepIndex * stepSize}%` }} aria-hidden="true" />
        ))}
      </div>

      <div className="anchor-slider__steps" aria-hidden="true">
        {steps.map((step, stepIndex) => (
          <span
            key={step}
            className={stepIndex === index ? 'anchor-slider__step anchor-slider__step--current' : 'anchor-slider__step'}
            style={{ left: `${stepIndex * stepSize}%` }}
          >
            {step}
          </span>
        ))}
      </div>
    </div>
  )
}

export default AnchorSlider
