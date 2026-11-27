// Règles des formulaires de compte, vérifiées dans le navigateur AVANT l'envoi.
// Ce sont les mêmes que celles du back (RegisterRequest, @ValidPassword) : l'utilisateur voit
// l'erreur tout de suite. Mais elles ne protègent rien : le back les vérifie de nouveau,
// car n'importe qui peut appeler l'API sans passer par ce formulaire.
// Les messages sont ceux du back, pour qu'une erreur ait le même texte d'où qu'elle vienne.

export const PASSWORD_MIN_LENGTH = 12
// Limite de BCrypt, en octets (pas en caractères)
export const PASSWORD_MAX_BYTES = 72
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,30}$/

// Erreur du mot de passe, ou null s'il est valide.
// [...password].length compte les vrais caractères (un emoji = 1), comme codePointCount côté Java.
// TextEncoder donne les octets UTF-8 ("é" = 2 octets, un emoji = 4).
export function passwordError(password) {
  if ([...password].length < PASSWORD_MIN_LENGTH) {
    return `must be at least ${PASSWORD_MIN_LENGTH} characters`
  }
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return `must not exceed ${PASSWORD_MAX_BYTES} bytes (accented letters and emojis count for more than one)`
  }
  return null
}

// Erreurs du formulaire "Sign up", rangées par nom de champ (même forme que les erreurs 400 du back)
export function signupErrors({ username, email, password, confirmPassword, acceptTerms }) {
  const errors = {}
  if (!USERNAME_PATTERN.test(username)) {
    errors.username = 'must be 3 to 30 characters: letters, digits, hyphens and underscores'
  }
  if (!email.trim()) {
    errors.email = 'must not be blank'
  }
  const passwordProblem = passwordError(password)
  if (passwordProblem) {
    errors.password = passwordProblem
  } else if (password !== confirmPassword) {
    // Seule règle propre au front : le back ne reçoit pas la confirmation
    errors.confirmPassword = 'passwords do not match'
  }
  if (!acceptTerms) {
    errors.acceptTerms = 'you must accept the Terms and Privacy Policy'
  }
  return errors
}

// Erreurs du formulaire "Log in" : seulement les champs vides (pas de règle de longueur à la connexion)
export function loginErrors({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'must not be blank'
  if (!password) errors.password = 'must not be blank'
  return errors
}

// Erreurs du formulaire "Change password" (page du compte). Mêmes règles que le back
// (ChangePasswordRequest) : mot de passe actuel non vide, nouveau mot de passe comme à l'inscription.
export function changePasswordErrors({ currentPassword, newPassword, confirmPassword }) {
  const errors = {}
  if (!currentPassword) errors.currentPassword = 'must not be blank'
  const passwordProblem = passwordError(newPassword)
  if (passwordProblem) {
    errors.newPassword = passwordProblem
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = 'passwords do not match'
  }
  return errors
}

// Erreurs du formulaire "Delete account" : le mot de passe est redemandé
export function deleteAccountErrors({ password }) {
  return password ? {} : { password: 'must not be blank' }
}

// "must be at least 12 characters" ->"Must be at least 12 characters." pour l'affichage sous un champ
export function toSentence(message) {
  const text = message.charAt(0).toUpperCase() + message.slice(1)
  return text.endsWith('.') ? text : `${text}.`
}
