import './FormField.css'

// Un champ de formulaire : le libellé au-dessus, le champ en dessous (maquette Auth).
// Props :
//   id    : l'id du champ, relié au libellé par htmlFor (cliquer sur le libellé met le focus
//           dans le champ, et un lecteur d'écran lit le libellé quand on arrive dans le champ)
//   label : le texte du libellé ("Email")
//   aside : élément facultatif affiché à droite du libellé ("Forgot password?")
//   ...inputProps : toutes les autres props (type, name, placeholder, autoComplete...) sont
//                   regroupées dans un objet et passées telles quelles à <input>
function FormField({ id, label, aside, ...inputProps }) {
  return (
    <div className="form-field">
      <div className="form-field__head">
        <label htmlFor={id} className="form-field__label">{label}</label>
        {aside}
      </div>
      <input id={id} className="form-field__input" {...inputProps} />
    </div>
  )
}

export default FormField
