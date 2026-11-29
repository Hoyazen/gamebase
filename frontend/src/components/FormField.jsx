import './FormField.css'

// Un champ de formulaire : le libellé au-dessus, le champ en dessous (maquette Auth).
// Props :
//   id    : l'id du champ, relié au libellé par htmlFor (cliquer sur le libellé met le focus
//           dans le champ, et un lecteur d'écran lit le libellé quand on arrive dans le champ)
//   label : le texte du libellé ("Email")
//   aside : élément facultatif affiché à droite du libellé ("Forgot password?")
//   help  : texte d'aide facultatif, affiché sous le champ (le format attendu, par exemple)
//   error : message d'erreur facultatif, affiché sous le champ
//   multiline : vrai pour une zone de texte sur plusieurs lignes (<textarea>) au lieu d'un <input>
//               (le contenu JSON d'une fiche, dans l'espace admin)
//   ...inputProps : toutes les autres props (type, name, placeholder, autoComplete, value, onChange...)
//                   sont regroupées dans un objet et passées telles quelles à <input>
function FormField({ id, label, aside, help, error, multiline = false, ...inputProps }) {
  const helpId = `${id}-help`
  const errorId = `${id}-error`
  // aria-describedby peut contenir plusieurs ids séparés par des espaces : l'aide, puis l'erreur.
  // Sans aide ni erreur, l'attribut n'est pas écrit (undefined).
  const describedBy = [help && helpId, error && errorId].filter(Boolean).join(' ') || undefined
  // Une variable qui commence par une majuscule peut servir de balise JSX : <Control /> écrit
  // <textarea> ou <input> selon l'option
  const Control = multiline ? 'textarea' : 'input'

  return (
    <div className="form-field">
      <div className="form-field__head">
        <label htmlFor={id} className="form-field__label">{label}</label>
        {aside}
      </div>
      {/* aria-invalid : le lecteur d'écran annonce que le champ est faux.
          aria-describedby : il lit aussi l'aide et le message d'erreur, reliés par leur id. */}
      <Control
        id={id}
        className={multiline ? 'form-field__input form-field__input--multiline' : 'form-field__input'}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {help && <p id={helpId} className="form-field__help">{help}</p>}
      {error && <p id={errorId} className="form-field__error">{error}</p>}
    </div>
  )
}

export default FormField
