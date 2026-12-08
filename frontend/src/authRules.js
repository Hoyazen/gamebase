// Règles des formulaires de compte, avant envoi. Mêmes règles et messages que le back,
// qui revérifie tout (on peut appeler l'API sans ce formulaire).

export const PASSWORD_MIN_LENGTH = 12
// limite de BCrypt, en octets
export const PASSWORD_MAX_BYTES = 72
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,30}$/

// [...password] compte un emoji pour 1 ; TextEncoder donne les octets UTF-8
export function passwordError(password) {
  if ([...password].length < PASSWORD_MIN_LENGTH) {
    return `must be at least ${PASSWORD_MIN_LENGTH} characters`
  }
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return `must not exceed ${PASSWORD_MAX_BYTES} bytes (accented letters and emojis count for more than one)`
  }
  return null
}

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
    // seule règle propre au front
    errors.confirmPassword = 'passwords do not match'
  }
  if (!acceptTerms) {
    errors.acceptTerms = 'you must accept the Terms and Privacy Policy'
  }
  return errors
}

// pas de longueur minimale à la connexion
export function loginErrors({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'must not be blank'
  if (!password) errors.password = 'must not be blank'
  return errors
}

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

export function deleteAccountErrors({ password }) {
  return password ? {} : { password: 'must not be blank' }
}

// "must be…" -> "Must be…."
export function toSentence(message) {
  const text = message.charAt(0).toUpperCase() + message.slice(1)
  return text.endsWith('.') ? text : `${text}.`
}
