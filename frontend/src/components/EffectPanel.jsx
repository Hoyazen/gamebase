import './EffectPanel.css'

// Cadre d'un effet : nom en gras, puis le texte de l'effet.
// Sert à "Effect" (arme, epiphany) et à "Set effect" (artefact).
// Props :
//   name   : le nom de l'effet ("The Bloodbath"), facultatif
//   text   : le texte de l'effet
//   slider : un slider affiché en haut du cadre, facultatif (raffinements de l'arme)
function EffectPanel({ name, text, slider }) {
  // Avec un slider, la maquette (Bloodbath) espace plus le nom et le texte que sans (Bloodline Feud)
  const className = slider ? 'panel effect-panel effect-panel--with-slider' : 'panel effect-panel'

  return (
    <div className={className}>
      {slider && <div className="effect-panel__slider">{slider}</div>}
      <div className="effect-panel__body">
        {name && <span className="effect-panel__name">{name}</span>}
        {/* Texte simple pour l'instant : les chiffres ne sont pas colorés comme dans la maquette */}
        <p className="effect-panel__text">{text}</p>
      </div>
    </div>
  )
}

export default EffectPanel
