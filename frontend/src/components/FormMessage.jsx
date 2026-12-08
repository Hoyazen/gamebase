import './FormField.css'

// Erreur générale d'un formulaire, lue tout de suite (role="alert").
export function FormMessage({ message }) {
  return message ? <p className="form-message" role="alert">{message}</p> : null
}

// Info après une réussite, annoncée sans interrompre (role="status").
export function FormNotice({ notice }) {
  return notice ? <p className="form-notice" role="status">{notice}</p> : null
}
