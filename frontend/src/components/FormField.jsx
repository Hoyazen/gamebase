import './FormField.css'

// Champ de formulaire avec libellé, aide et erreur facultatives. multiline : <textarea>.
// Les autres props vont directement à l'input.
function FormField({ id, label, aside, help, error, multiline = false, ...inputProps }) {
  const helpId = `${id}-help`
  const errorId = `${id}-error`
  // aide puis erreur ; undefined s'il n'y a rien
  const describedBy = [help && helpId, error && errorId].filter(Boolean).join(' ') || undefined
  // majuscule : utilisable comme balise JSX
  const Control = multiline ? 'textarea' : 'input'

  return (
    <div className="form-field">
      <div className="form-field__head">
        <label htmlFor={id} className="form-field__label">{label}</label>
        {aside}
      </div>
      {/* Le lecteur d'écran annonce l'erreur et lit l'aide */}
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
