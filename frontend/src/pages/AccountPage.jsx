import { useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router'
import { changePassword } from '../api/auth.js'
import { useUser } from '../api/userContext.js'
import { changePasswordErrors, deleteAccountErrors, toSentence } from '../authRules.js'
import FormField from '../components/FormField.jsx'
import { FormMessage, FormNotice } from '../components/FormMessage.jsx'
import PageHero from '../components/PageHero.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import StatGrid from '../components/StatGrid.jsx'
import TopBar from '../components/TopBar.jsx'
import { formErrorState } from '../formErrors.js'
import { formatDate } from '../text.js'
import './AccountPage.css'

// Page du compte, réservée aux connectés. Afficher les données sert aussi de droit d'accès RGPD (art. 15).
function AccountPage() {
  const games = useOutletContext()
  const { user, logout } = useUser()
  const navigate = useNavigate()
  const [error, setError] = useState(null)

  const firstLiveGame = games.find((game) => !game.comingSoon)

  // replace : "Retour" ne ramène pas sur une page réservée
  function goHome() {
    navigate('/', { replace: true })
  }

  async function handleLogout() {
    setError(null)
    try {
      await logout()
      goHome()
    } catch {
      // le cookie est peut-être encore là : on ne fait pas croire le contraire
      setError('Could not log out. Please try again.')
    }
  }

  return (
    <>
      <title>Gamebase - My account</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: 'My account' }]} />
      <PageHero eyebrow="Gamebase" title="My account" banner={firstLiveGame?.banner} />

      <div className="page-content page-content--compact account">
        <section className="section" aria-label="Account details">
          <StatGrid fluid stats={[
            { stat: 'Username', value: user.username },
            { stat: 'Email', value: user.email },
            { stat: 'Member since', value: formatDate(user.createdAt) },
          ]} />
          <div className="btn-row">
            <Link to="/account/favorites" className="btn btn-ghost">My favorites</Link>
            {/* les autres comptes ne voient aucun lien vers l'admin */}
            {user.role === 'ADMIN' && <Link to="/admin" className="btn btn-ghost">Admin</Link>}
            <button type="button" className="btn btn-ghost" onClick={handleLogout}>Log out</button>
            {error && <p className="account__error" role="alert">{error}</p>}
          </div>
        </section>

        <section className="section" aria-label="Change password">
          <SectionHeading title="Change password" />
          <ChangePasswordForm />
        </section>

        <section className="section" aria-label="Delete account">
          <SectionHeading title="Delete account" />
          <DeleteAccount onDeleted={goHome} />
        </section>
      </div>
    </>
  )
}

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' }

// Le mot de passe actuel est redemandé (ordinateur resté connecté).
// Le back déconnecte les autres appareils mais garde celui-ci connecté.
function ChangePasswordForm() {
  const [values, setValues] = useState(EMPTY_PASSWORDS)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [notice, setNotice] = useState(null)
  const [sending, setSending] = useState(false)

  function update(event) {
    setValues({ ...values, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = changePasswordErrors(values)
    setErrors(found)
    setMessage(null)
    setNotice(null)
    if (Object.keys(found).length > 0) return

    setSending(true)
    try {
      // la confirmation n'est pas envoyée
      await changePassword(values.currentPassword, values.newPassword)
      // on ne laisse pas les mots de passe dans la page
      setValues(EMPTY_PASSWORDS)
      setNotice('Your password has been changed. You have been logged out on your other devices.')
    } catch (error) {
      // 400 sous le bon champ ; 429 : trop d'essais
      const state = formErrorState(error)
      setErrors(state.errors)
      setMessage(state.message)
    } finally {
      setSending(false)
    }
  }

  const fieldError = (name) => errors[name] && toSentence(errors[name])

  return (
    <form className="form account__form" onSubmit={handleSubmit} noValidate>
      <FormNotice notice={notice} />
      <FormMessage message={message} />
      {/* autocomplete : le gestionnaire de mots de passe remplit le bon champ */}
      <FormField id="account-current-password" label="Current password" type="password" name="currentPassword"
        autoComplete="current-password"
        value={values.currentPassword} onChange={update} error={fieldError('currentPassword')} />
      <FormField id="account-new-password" label="New password" type="password" name="newPassword"
        placeholder="At least 12 characters" autoComplete="new-password"
        value={values.newPassword} onChange={update} error={fieldError('newPassword')} />
      <FormField id="account-confirm-password" label="Confirm new password" type="password" name="confirmPassword"
        placeholder="Repeat your new password" autoComplete="new-password"
        value={values.confirmPassword} onChange={update} error={fieldError('confirmPassword')} />
      <button type="submit" className="btn-accent form-submit" disabled={sending}>Change password</button>
    </form>
  )
}

// Suppression en deux temps (mot de passe redemandé) : pas d'action irréversible sur un seul clic.
// Le back efface le compte et ses favoris (RGPD, droit à l'effacement).
function DeleteAccount({ onDeleted }) {
  const { deleteAccount } = useUser()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [sending, setSending] = useState(false)
  // le focus y revient après "Cancel"
  const toggleButton = useRef(null)

  function close() {
    setOpen(false)
    setPassword('')
    setErrors({})
    setMessage(null)
    toggleButton.current.focus()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = deleteAccountErrors({ password })
    setErrors(found)
    setMessage(null)
    if (Object.keys(found).length > 0) return

    setSending(true)
    try {
      await deleteAccount(password)
      onDeleted()
    } catch (error) {
      const state = formErrorState(error)
      setErrors(state.errors)
      setMessage(state.message)
      setSending(false)
    }
  }

  return (
    <div className="account__delete">
      <p className="account__text">
        This permanently deletes your account: your email, username, password and favorites.
        It cannot be undone.
      </p>
      <button type="button" ref={toggleButton} className="btn btn-danger"
        aria-expanded={open} aria-controls="delete-account-form"
        onClick={() => (open ? close() : setOpen(true))}>
        Delete my account
      </button>

      {open && (
        <form id="delete-account-form" className="form account__form" onSubmit={handleSubmit} noValidate>
          <FormMessage message={message} />
          {/* ouvert par un clic : focus directement dans le champ */}
          <FormField id="delete-password" label="Enter your password to confirm" type="password" name="password"
            autoComplete="current-password" autoFocus
            value={password} onChange={(event) => setPassword(event.target.value)}
            error={errors.password && toSentence(errors.password)} />
          <div className="btn-row">
            <button type="submit" className="btn btn-danger" disabled={sending}>
              Delete permanently
            </button>
            <button type="button" className="btn btn-ghost" onClick={close} disabled={sending}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default AccountPage
