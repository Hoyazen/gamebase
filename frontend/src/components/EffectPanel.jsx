import './EffectPanel.css'

// Cadre d'un effet (arme, epiphany, set d'artefacts), avec un slider facultatif.
function EffectPanel({ name, text, slider }) {
  // avec slider, plus d'espace entre nom et texte (maquette)
  const className = slider ? 'panel effect-panel effect-panel--with-slider' : 'panel effect-panel'

  return (
    <div className={className}>
      {slider && <div className="effect-panel__slider">{slider}</div>}
      <div className="effect-panel__body">
        {name && <span className="effect-panel__name">{name}</span>}
        {/* Texte simple : les chiffres ne sont pas encore colorés comme dans la maquette */}
        <p className="effect-panel__text">{text}</p>
      </div>
    </div>
  )
}

export default EffectPanel
