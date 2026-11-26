import { useState } from 'react'
import { Navigate, useLocation, useOutletContext, useSearchParams } from 'react-router'
import { ApiError } from '../api/client.js'
import { useUser } from '../api/userContext.js'
import { loginErrors, signupErrors, toSentence } from '../authRules.js'
import AccountBenefits from '../components/AccountBenefits.jsx'
import FormField from '../components/FormField.jsx'
import HeroBackground from '../components/HeroBackground.jsx'
import { DiscordIcon } from '../components/icons.jsx'
import Tabs, { TabPanel } from '../components/Tabs.jsx'
import TopBar from '../components/TopBar.jsx'
import { LOGO } from '../imageFiles.js'
import './LoginPage.css'

// Les deux onglets, et les textes qui changent avec l'onglet choisi (maquette Auth)
const TABS = [
  { id: 'login', label: 'Log in' },
  { id: 'signup', label: 'Sign up' },
]
const TEXTS = {
  login: {
    title: 'Welcome back',
    subtitle: 'Log in to find your saved games and bookmarks.',
    switchText: 'No account yet?',
  },
  signup: {
    title: 'Create your account',
    subtitle: 'Free, and only takes a minute.',
    switchText: 'Already have an account?',
  },
}

// Message quand l'erreur ne vient pas des données saisies (back arrêté, erreur 500...)
const GENERIC_ERROR = 'Something went wrong. Please try again later.'

// Transforme une erreur de l'API en erreurs à afficher :
//   400 avec des champs -> un message sous chaque champ ;
//   409 (pseudo déjà pris) -> un message sous le champ conflictField ;
//   autre erreur du client (401 mauvais identifiants, 429 trop d'essais) -> le message du back ;
//   le reste -> un message général.
function errorState(error, conflictField) {
  if (!(error instanceof ApiError) || error.status >= 500) {
    return { errors: {}, message: GENERIC_ERROR }
  }
  if (error.status === 400 && Object.keys(error.errors).length > 0) {
    return { errors: error.errors, message: null }
  }
  if (error.status === 409 && conflictField) {
    return { errors: { [conflictField]: error.message }, message: null }
  }
  return { errors: {}, message: error.message }
}

// Page de connexion et d'inscription (/login), maquette Auth.dc.html.
// L'onglet choisi est lu dans l'adresse : /login?tab=signup ouvre "Sign up".
// L'adresse est la seule source de l'onglet : un lien "Create account" cliqué alors qu'on est
// déjà sur /login change aussi l'onglet (la page n'est pas recréée, seule l'adresse change).
function LoginPage() {
  // La liste des jeux, déjà chargée par SiteLayout : sert au fond de la partie visuelle
  const games = useOutletContext()
  const { user } = useUser()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  // Après une inscription réussie : l'email à remettre dans "Log in" et le message du back
  const [registered, setRegistered] = useState(null)

  // Toute autre valeur (ou pas de paramètre) donne "Log in"
  const tab = searchParams.get('tab') === 'signup' ? 'signup' : 'login'
  const otherTab = tab === 'login' ? 'signup' : 'login'
  const texts = TEXTS[tab]
  const tabLabel = TABS.find((t) => t.id === tab).label

  // replace : changer d'onglet remplace l'adresse au lieu d'en ajouter une à l'historique,
  // sinon le bouton "Retour" du navigateur reviendrait d'abord sur l'onglet précédent
  function selectTab(id) {
    setRegistered(null)
    setSearchParams(id === 'signup' ? { tab: 'signup' } : {}, { replace: true })
  }

  // Inscription réussie : on passe sur "Log in", avec l'email déjà rempli et le message du back
  function handleRegistered(email, message) {
    setRegistered({ email, message })
    setSearchParams({}, { replace: true })
  }

  // Déjà connecté (ou connexion qui vient de réussir) : on quitte la page.
  // Retour à la page qui a demandé la connexion (RequireAuth la met dans state.from), sinon le compte.
  // state.from est écrit par notre propre code, jamais lu dans l'adresse : un lien piégé
  // ne peut pas rediriger vers un autre site.
  if (user) {
    const from = typeof location.state?.from === 'string' ? location.state.from : '/account'
    return <Navigate to={from} replace />
  }

  // Même fond que le hero de l'accueil : la bannière du premier jeu disponible
  const firstLiveGame = games.find((game) => !game.comingSoon)

  return (
    <>
      <title>{`Gamebase – ${tabLabel}`}</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: tabLabel }]} />

      <section className="auth">
        <div className="auth__card">
          {/* Partie visuelle : décorative, sauf le titre et la liste des avantages */}
          {/* .hero-banner : le fond HeroBackground passe derrière le contenu de ce bloc */}
          <div className="auth-visual hero-banner">
            <HeroBackground image={firstLiveGame?.banner} />
            <div className="auth-visual__content">
              <img src={LOGO} alt="" width="40" height="36" className="auth-visual__logo" />
              <p className="auth-visual__title">
                Make Gamebase<br />yours<span className="auth-visual__dot" aria-hidden="true">.</span>
              </p>
              <AccountBenefits column />
            </div>
          </div>

          <div className="auth__form-side">
            <Tabs label="Account" tabs={TABS} selected={tab} onChange={selectTab} idPrefix="account" fill />

            <div className="auth__heading">
              <h1 className="auth__title">{texts.title}</h1>
              <p className="auth__subtitle">{texts.subtitle}</p>
            </div>

            {/* La connexion Discord viendra plus tard : bouton désactivé d'ici là.
                disabled : le bouton ne peut être ni cliqué ni atteint avec Tab,
                et un lecteur d'écran l'annonce comme indisponible. */}
            <button type="button" className="btn-discord auth__discord" disabled>
              <DiscordIcon /> Continue with Discord
            </button>

            {/* Les traits de chaque côté sont dessinés par le CSS */}
            <p className="auth__divider">or with email</p>

            <TabPanel idPrefix="account" id={tab}>
              {tab === 'login'
                ? <LoginForm initialEmail={registered?.email} notice={registered?.message} />
                : <SignupForm onRegistered={handleRegistered} />}
            </TabPanel>

            <p className="auth__switch">
              {texts.switchText}{' '}
              <button type="button" className="auth__switch-button" onClick={() => selectTab(otherTab)}>
                {TABS.find((t) => t.id === otherTab).label}
              </button>
            </p>
          </div>
        </div>
      </section>
    </>
  )
}

// Message général d'un formulaire (mauvais identifiants, trop d'essais...).
// role="alert" : un lecteur d'écran le lit dès qu'il apparaît.
function FormMessage({ message }) {
  return message ? <p className="auth__message" role="alert">{message}</p> : null
}

// Formulaire "Log in". Les autocomplete aident le navigateur et les gestionnaires de mots
// de passe à remplir le bon champ (current-password : le mot de passe déjà enregistré).
// La case "Remember me" de la maquette est retirée : le token dure 7 jours dans tous les cas.
function LoginForm({ initialEmail = '', notice }) {
  const { login } = useUser()
  // Champs "contrôlés" : leur valeur est dans l'état React, mise à jour à chaque frappe
  const [values, setValues] = useState({ email: initialEmail, password: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [sending, setSending] = useState(false)

  function update(event) {
    setValues({ ...values, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    // Empêche le navigateur d'envoyer le formulaire lui-même et de recharger la page
    event.preventDefault()
    const found = loginErrors(values)
    setErrors(found)
    setMessage(null)
    if (Object.keys(found).length > 0) return

    setSending(true)
    try {
      // Réussite : UserProvider reçoit l'utilisateur, et LoginPage redirige toute seule
      await login(values.email.trim(), values.password)
    } catch (error) {
      const state = errorState(error)
      setErrors(state.errors)
      setMessage(state.message)
      setSending(false)
    }
  }

  return (
    // noValidate : pas les bulles d'erreur du navigateur, nos messages à la place (mêmes textes que le back)
    <form className="auth__form" onSubmit={handleSubmit} noValidate>
      {/* role="status" : annoncé par un lecteur d'écran, sans interrompre comme une alerte */}
      {notice && <p className="auth__notice" role="status">{notice}</p>}
      <FormMessage message={message} />
      <FormField id="login-email" label="Email" type="email" name="email"
        placeholder="you@example.com" autoComplete="email"
        value={values.email} onChange={update} error={errors.email && toSentence(errors.email)} />
      {/* "Forgot password?" n'a pas encore de page (envoi d'emails prévu plus tard) : du texte, pas un lien mort */}
      <FormField id="login-password" label="Password" type="password" name="password"
        placeholder="••••••••" autoComplete="current-password"
        value={values.password} onChange={update} error={errors.password && toSentence(errors.password)}
        aside={<span className="auth__aside">Forgot password?</span>} />
      <button type="submit" className="btn-accent auth__submit" disabled={sending}>Log in</button>
    </form>
  )
}

// Formulaire "Sign up". new-password : le navigateur peut proposer un mot de passe solide.
function SignupForm({ onRegistered }) {
  const { register } = useUser()
  const [values, setValues] = useState({
    username: '', email: '', password: '', confirmPassword: '', acceptTerms: false,
  })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [sending, setSending] = useState(false)

  // Une case à cocher donne "checked", les autres champs "value"
  function update(event) {
    const { name, type, checked, value } = event.target
    setValues({ ...values, [name]: type === 'checkbox' ? checked : value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = signupErrors(values)
    setErrors(found)
    setMessage(null)
    if (Object.keys(found).length > 0) return

    setSending(true)
    try {
      const email = values.email.trim()
      // La confirmation n'est pas envoyée : elle ne sert qu'à éviter une faute de frappe
      const result = await register({
        username: values.username, email, password: values.password, acceptTerms: values.acceptTerms,
      })
      onRegistered(email, result.message)
    } catch (error) {
      // 409 : le pseudo est pris, le message va sous le champ Username
      const state = errorState(error, 'username')
      setErrors(state.errors)
      setMessage(state.message)
      setSending(false)
    }
  }

  const termsError = errors.acceptTerms && toSentence(errors.acceptTerms)

  return (
    <form className="auth__form" onSubmit={handleSubmit} noValidate>
      <FormMessage message={message} />
      <FormField id="signup-username" label="Username" type="text" name="username"
        placeholder="Your pseudo" autoComplete="username"
        value={values.username} onChange={update} error={errors.username && toSentence(errors.username)} />
      <FormField id="signup-email" label="Email" type="email" name="email"
        placeholder="you@example.com" autoComplete="email"
        value={values.email} onChange={update} error={errors.email && toSentence(errors.email)} />
      <FormField id="signup-password" label="Password" type="password" name="password"
        placeholder="At least 12 characters" autoComplete="new-password"
        value={values.password} onChange={update} error={errors.password && toSentence(errors.password)} />
      <FormField id="signup-confirm" label="Confirm password" type="password" name="confirmPassword"
        placeholder="Repeat your password" autoComplete="new-password"
        value={values.confirmPassword} onChange={update}
        error={errors.confirmPassword && toSentence(errors.confirmPassword)} />
      {/* "Terms" et "Privacy Policy" n'ont pas encore de page (3d) : du texte, pas des liens morts */}
      <div>
        <label className="auth__check auth__check--top">
          <input type="checkbox" name="acceptTerms" checked={values.acceptTerms} onChange={update}
            aria-invalid={termsError ? true : undefined}
            aria-describedby={termsError ? 'signup-terms-error' : undefined} />
          <span>
            I agree to the <span className="auth__term">Terms</span> and{' '}
            <span className="auth__term">Privacy Policy</span>
          </span>
        </label>
        {/* Même style que les erreurs des champs (FormField.css) */}
        {termsError && <p id="signup-terms-error" className="form-field__error">{termsError}</p>}
      </div>
      <button type="submit" className="btn-accent auth__submit" disabled={sending}>Create account</button>
    </form>
  )
}

export default LoginPage
