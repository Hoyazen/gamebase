import './AnchorSlider.css'

// Slider à points d'ancrage (raffinements, niveaux). Un <input type="range"> invisible posé sur le dessin
// gère souris, doigt et clavier ; les points dessinés sont décoratifs.
function AnchorSlider({ label, steps, index, onChange, value }) {
  // 0 %, 25 %, 50 %… (0 % s'il n'y a qu'un point)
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
        {/* Input avant les points : le sélecteur ~ peut entourer le point choisi au focus clavier */}
        <input
          type="range"
          className="anchor-slider__input"
          min="0"
          max={steps.length - 1}
          step="1"
          value={index}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-label={label}
          // annonce "R3" au lieu de "2"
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
