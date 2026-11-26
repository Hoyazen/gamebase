import './FormField.css'

// Un champ de formulaire : le libellé au-dessus, le champ en dessous (maquette Auth).
// Props :
//   id    : l'id du champ, relié au libellé par htmlFor (cliquer sur le libellé met le focus
//           dans le champ, et un lecteur d'écran lit le libellé quand on arrive dans le champ)
//   label : le texte du libellé ("Email")
//   aside : élément facultatif affiché à droite du libellé ("Forgot password?")
//   error : message d'erreur facultatif, affiché sous le champ
//   ...inputProps : toutes les autres props (type, name, placeholder, autoComplete, value, onChange...)
//                   sont regroupées dans un objet et passées telles quelles à <input>
function FormField({ id, label, aside, error, ...inputProps }) {
  const errorId = `${id}-error`

  return (
    <div className="form-field">
      <div className="form-field__head">
        <label htmlFor={id} className="form-field__label">{label}</label>
        {aside}
      </div>
      {/* aria-invalid : le lecteur d'écran annonce que le champ est faux.
          aria-describedby : il lit aussi le message d'erreur, relié par son id. */}
      <input
        id={id}
        className="form-field__input"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      {error && <p id={errorId} className="form-field__error">{error}</p>}
    </div>
  )
}

export default FormField
