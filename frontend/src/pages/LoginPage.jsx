import { useState } from 'react'
import { Link, Navigate, useLocation, useOutletContext, useSearchParams } from 'react-router'
import { useUser } from '../api/userContext.js'
import { loginErrors, signupErrors, toSentence } from '../authRules.js'
import AccountBenefits from '../components/AccountBenefits.jsx'
import FormField from '../components/FormField.jsx'
import { FormMessage, FormNotice } from '../components/FormMessage.jsx'
import { formErrorState } from '../formErrors.js'
import HeroBackground from '../components/HeroBackground.jsx'
import { DiscordIcon } from '../components/icons.jsx'
import Tabs, { TabPanel } from '../components/Tabs.jsx'
import TopBar from '../components/TopBar.jsx'
import { LOGO } from '../imageFiles.js'
import './LoginPage.css'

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

// Connexion et inscription. L'onglet vient seulement de l'adresse (/login?tab=signup) :
// un lien "Create account" cliqué sur /login change donc aussi l'onglet.
function LoginPage() {
  // pour le fond
  const games = useOutletContext()
  const { user } = useUser()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  // email à remettre dans "Log in" et message du back
  const [registered, setRegistered] = useState(null)

  const tab = searchParams.get('tab') === 'signup' ? 'signup' : 'login'
  const otherTab = tab === 'login' ? 'signup' : 'login'
  const texts = TEXTS[tab]
  const tabLabel = TABS.find((t) => t.id === tab).label

  // replace : "Retour" ne revient pas d'abord sur l'onglet précédent
  function selectTab(id) {
    setRegistered(null)
    setSearchParams(id === 'signup' ? { tab: 'signup' } : {}, { replace: true })
  }

  function handleRegistered(email, message) {
    setRegistered({ email, message })
    setSearchParams({}, { replace: true })
  }

  // Connecté : retour à la page qui a demandé la connexion, sinon le compte.
  // state.from vient de notre code, jamais de l'URL : pas de redirection vers un autre site.
  if (user) {
    const from = typeof location.state?.from === 'string' ? location.state.from : '/account'
    return <Navigate to={from} replace />
  }

  const firstLiveGame = games.find((game) => !game.comingSoon)

  return (
    <>
      <title>{`Gamebase - ${tabLabel}`}</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: tabLabel }]} />

      <section className="auth">
        <div className="auth__card">
          {/* Partie visuelle décorative ; .hero-banner place le fond derrière */}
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

            {/* Connexion Discord prévue plus tard : bouton désactivé */}
            <button type="button" className="btn-discord auth__discord" disabled>
              <DiscordIcon /> Continue with Discord
            </button>

            {/* traits dessinés en CSS */}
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

// La case "Remember me" de la maquette est retirée : le token dure 7 jours dans tous les cas.
function LoginForm({ initialEmail = '', notice }) {
  const { login } = useUser()
  const [values, setValues] = useState({ email: initialEmail, password: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [sending, setSending] = useState(false)

  function update(event) {
    setValues({ ...values, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = loginErrors(values)
    setErrors(found)
    setMessage(null)
    if (Object.keys(found).length > 0) return

    setSending(true)
    try {
      // LoginPage redirige toute seule
      await login(values.email.trim(), values.password)
    } catch (error) {
      const state = formErrorState(error)
      setErrors(state.errors)
      setMessage(state.message)
      setSending(false)
    }
  }

  return (
    // noValidate : nos messages plutôt que les bulles du navigateur
    <form className="form" onSubmit={handleSubmit} noValidate>
      <FormNotice notice={notice} />
      <FormMessage message={message} />
      <FormField id="login-email" label="Email" type="email" name="email"
        placeholder="you@example.com" autoComplete="email"
        value={values.email} onChange={update} error={errors.email && toSentence(errors.email)} />
      {/* "Forgot password?" n'a pas encore de page : du texte, pas un lien mort */}
      <FormField id="login-password" label="Password" type="password" name="password"
        placeholder="••••••••" autoComplete="current-password"
        value={values.password} onChange={update} error={errors.password && toSentence(errors.password)}
        aside={<span className="auth__aside">Forgot password?</span>} />
      <button type="submit" className="btn-accent form-submit" disabled={sending}>Log in</button>
    </form>
  )
}

function SignupForm({ onRegistered }) {
  const { register } = useUser()
  const [values, setValues] = useState({
    username: '', email: '', password: '', confirmPassword: '', acceptTerms: false,
  })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [sending, setSending] = useState(false)

  // case à cocher : "checked"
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
      // la confirmation n'est pas envoyée
      const result = await register({
        username: values.username, email, password: values.password, acceptTerms: values.acceptTerms,
      })
      onRegistered(email, result.message)
    } catch (error) {
      // 409 : pseudo pris
      const state = formErrorState(error, 'username')
      setErrors(state.errors)
      setMessage(state.message)
      setSending(false)
    }
  }

  const termsError = errors.acceptTerms && toSentence(errors.acceptTerms)

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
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
      {/* Nouvel onglet pour ne pas perdre le formulaire ; un texte caché le dit au lecteur d'écran */}
      <div>
        <label className="auth__check auth__check--top">
          <input type="checkbox" name="acceptTerms" checked={values.acceptTerms} onChange={update}
            aria-invalid={termsError ? true : undefined}
            aria-describedby={termsError ? 'signup-terms-error' : undefined} />
          <span>
            I agree to the <NewTabLink to="/terms">Terms</NewTabLink> and{' '}
            <NewTabLink to="/privacy">Privacy Policy</NewTabLink>
          </span>
        </label>
        {termsError && <p id="signup-terms-error" className="form-field__error">{termsError}</p>}
      </div>
      <button type="submit" className="btn-accent form-submit" disabled={sending}>Create account</button>
    </form>
  )
}

// noopener : la nouvelle page ne peut pas agir sur celle-ci
function NewTabLink({ to, children }) {
  return (
    <Link to={to} className="auth__term" target="_blank" rel="noopener noreferrer">
      {children}{' '}<span className="visually-hidden">(opens in a new tab)</span>
    </Link>
  )
}

export default LoginPage
