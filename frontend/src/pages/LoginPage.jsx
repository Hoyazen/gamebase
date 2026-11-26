import { useOutletContext, useSearchParams } from 'react-router'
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

// Étape 2 : affichage seulement. Les formulaires seront branchés au back à l'étape 3.
// preventDefault empêche le navigateur d'envoyer le formulaire et de recharger la page.
function handleSubmit(event) {
  event.preventDefault()
}

// Page de connexion et d'inscription (/login), maquette Auth.dc.html.
// L'onglet choisi est lu dans l'adresse : /login?tab=signup ouvre "Sign up".
// L'adresse est la seule source de l'onglet : un lien "Create account" cliqué alors qu'on est
// déjà sur /login change aussi l'onglet (la page n'est pas recréée, seule l'adresse change).
function LoginPage() {
  // La liste des jeux, déjà chargée par SiteLayout : sert au fond de la partie visuelle
  const games = useOutletContext()
  const [searchParams, setSearchParams] = useSearchParams()
  // Toute autre valeur (ou pas de paramètre) donne "Log in"
  const tab = searchParams.get('tab') === 'signup' ? 'signup' : 'login'
  const otherTab = tab === 'login' ? 'signup' : 'login'
  const texts = TEXTS[tab]
  const tabLabel = TABS.find((t) => t.id === tab).label

  // replace : changer d'onglet remplace l'adresse au lieu d'en ajouter une à l'historique,
  // sinon le bouton "Retour" du navigateur reviendrait d'abord sur l'onglet précédent
  function selectTab(id) {
    setSearchParams(id === 'signup' ? { tab: 'signup' } : {}, { replace: true })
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

            {/* La connexion Discord arrive à l'étape 3 : bouton désactivé d'ici là.
                disabled : le bouton ne peut être ni cliqué ni atteint avec Tab,
                et un lecteur d'écran l'annonce comme indisponible. */}
            <button type="button" className="btn-discord auth__discord" disabled>
              <DiscordIcon /> Continue with Discord
            </button>

            {/* Les traits de chaque côté sont dessinés par le CSS */}
            <p className="auth__divider">or with email</p>

            <TabPanel idPrefix="account" id={tab}>
              {tab === 'login' ? <LoginForm /> : <SignupForm />}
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

// Formulaire "Log in". Les autocomplete aident le navigateur et les gestionnaires de mots
// de passe à remplir le bon champ (current-password : le mot de passe déjà enregistré).
function LoginForm() {
  return (
    <form className="auth__form" onSubmit={handleSubmit}>
      <FormField id="login-email" label="Email" type="email" name="email"
        placeholder="you@example.com" autoComplete="email" />
      {/* "Forgot password?" n'a pas encore de page : du texte, pas un lien mort */}
      <FormField id="login-password" label="Password" type="password" name="password"
        placeholder="••••••••" autoComplete="current-password"
        aside={<span className="auth__aside">Forgot password?</span>} />
      <label className="auth__check">
        <input type="checkbox" name="remember" />
        Remember me
      </label>
      <button type="submit" className="btn-accent auth__submit">Log in</button>
    </form>
  )
}

// Formulaire "Sign up". new-password : le navigateur peut proposer un mot de passe solide.
function SignupForm() {
  return (
    <form className="auth__form" onSubmit={handleSubmit}>
      <FormField id="signup-username" label="Username" type="text" name="username"
        placeholder="Your pseudo" autoComplete="username" />
      <FormField id="signup-email" label="Email" type="email" name="email"
        placeholder="you@example.com" autoComplete="email" />
      <FormField id="signup-password" label="Password" type="password" name="password"
        placeholder="At least 8 characters" autoComplete="new-password" />
      <FormField id="signup-confirm" label="Confirm password" type="password" name="confirmPassword"
        placeholder="Repeat your password" autoComplete="new-password" />
      {/* "Terms" et "Privacy Policy" n'ont pas encore de page : du texte, pas des liens morts */}
      <label className="auth__check auth__check--top">
        <input type="checkbox" name="terms" />
        <span>
          I agree to the <span className="auth__term">Terms</span> and{' '}
          <span className="auth__term">Privacy Policy</span>
        </span>
      </label>
      <button type="submit" className="btn-accent auth__submit">Create account</button>
    </form>
  )
}

export default LoginPage
