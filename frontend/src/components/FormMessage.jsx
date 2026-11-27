import './FormField.css'

// Message général d'un formulaire (mauvais identifiants, trop d'essais...).
// role="alert" : un lecteur d'écran le lit dès qu'il apparaît.
export function FormMessage({ message }) {
  return message ? <p className="form-message" role="alert">{message}</p> : null
}

// Information après une réussite (compte créé, mot de passe changé).
// role="status" : annoncé par un lecteur d'écran, sans interrompre comme une alerte.
export function FormNotice({ notice }) {
  return notice ? <p className="form-notice" role="status">{notice}</p> : null
}
