import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import UserProvider from '../components/UserProvider.jsx'
import {
  accountFetchMock, clearCsrfCookie, GAMES, jsonResponse, problemResponse, setCsrfCookie, TEST_USER,
} from '../testData.js'

// Teste la page de connexion dans le site : routes, SiteLayout, UserProvider et LoginPage ensemble.
// fetch est simulé par un faux back (accountFetchMock) : aucun appel réseau.
// entries : l'historique de départ du MemoryRouter (une adresse, ou un objet avec state)
function renderAt(entry, fetchOptions) {
  const fetchMock = accountFetchMock(fetchOptions)
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter initialEntries={[entry]}>
      <UserProvider>
        <AppRoutes />
      </UserProvider>
    </MemoryRouter>,
  )
  return fetchMock
}

// Les appels faits à une route, avec leurs options (méthode, en-têtes, corps)
function callsTo(fetchMock, url) {
  return fetchMock.mock.calls.filter(([calledUrl]) => calledUrl === url)
}

function fill(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

function fillSignup({ username = 'ashley', email = 'ashley@example.com', password = 'correct horse battery',
  confirm = password, terms = true } = {}) {
  fill('Username', username)
  fill('Email', email)
  fill('Password', password)
  fill('Confirm password', confirm)
  if (terms) fireEvent.click(screen.getByLabelText(/I agree to the Terms/))
}

beforeEach(() => {
  setCsrfCookie()
})

afterEach(() => {
  vi.unstubAllGlobals()
  clearCsrfCookie()
})

describe('LoginPage : affichage', () => {
  it("s'ouvre sur l'onglet Log in, avec ses champs reliés à leur libellé, sans « Remember me »", async () => {
    renderAt('/login')

    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Gamebase / Log in')
    expect(screen.getByRole('tab', { name: 'Log in' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Sign up' })).toHaveAttribute('aria-selected', 'false')

    // getByLabelText trouve le champ par son libellé : il échoue si le <label> n'est pas relié
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'current-password')
    // Retirée : le token dure 7 jours dans tous les cas
    expect(screen.queryByLabelText('Remember me')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log in' })).toHaveAttribute('type', 'submit')
  })

  it("s'ouvre sur l'onglet Sign up avec /login?tab=signup", async () => {
    renderAt('/login?tab=signup')

    expect(await screen.findByRole('heading', { level: 1, name: 'Create your account' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Gamebase / Sign up')
    expect(screen.getByRole('tab', { name: 'Sign up' })).toHaveAttribute('aria-selected', 'true')

    expect(screen.getByLabelText('Username')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'new-password')
    // Même règle que le back (CNIL) : 12 caractères
    expect(screen.getByLabelText('Password')).toHaveAttribute('placeholder', 'At least 12 characters')
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute('autocomplete', 'new-password')
    expect(screen.getByLabelText(/I agree to the Terms/)).toHaveAttribute('type', 'checkbox')
    expect(screen.getByRole('button', { name: 'Create account' })).toHaveAttribute('type', 'submit')
  })

  it("change d'onglet au clic sur l'onglet, puis avec le lien du bas", async () => {
    renderAt('/login')
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' })

    fireEvent.click(screen.getByRole('tab', { name: 'Sign up' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Create your account' })).toBeInTheDocument()
    expect(screen.getByText('Already have an account?')).toBeInTheDocument()

    // Le bouton du bas ("Log in") ramène au premier onglet ; ce n'est pas le bouton d'envoi,
    // qui s'appelle "Create account" sur cet onglet
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByText('No account yet?')).toBeInTheDocument()
  })

  it("ouvre Terms et Privacy Policy dans un nouvel onglet, sans perdre le formulaire", async () => {
    renderAt('/login?tab=signup')
    await screen.findByRole('heading', { level: 1, name: 'Create your account' })

    // Le nom accessible annonce le nouvel onglet (texte caché)
    const terms = screen.getByRole('link', { name: 'Terms (opens in a new tab)' })
    expect(terms).toHaveAttribute('href', '/terms')
    expect(terms).toHaveAttribute('target', '_blank')
    expect(terms).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByRole('link', { name: 'Privacy Policy (opens in a new tab)' })).toHaveAttribute('href', '/privacy')
  })

  it('désactive le bouton Discord et ne crée aucun lien mort', async () => {
    renderAt('/login?tab=signup')
    await screen.findByRole('heading', { level: 1, name: 'Create your account' })

    expect(screen.getByRole('button', { name: /continue with discord/i })).toBeDisabled()

    fireEvent.click(screen.getByRole('tab', { name: 'Log in' }))
    expect(screen.getByText('Forgot password?').closest('a')).toBeNull()
  })

  it('affiche les avantages du compte sur la bannière du premier jeu disponible', async () => {
    renderAt('/login')
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' })

    expect(screen.getByText('Save your favourite games')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    // Le fond est décoratif (alt="") : on le retrouve par sa classe
    const image = document.querySelector('.auth-visual .hero-background__image')
    expect(image).toHaveAttribute('src', GAMES[0].banner)
    expect(image).toHaveAttribute('alt', '')
  })
})

describe('LoginPage : connexion', () => {
  it('envoie email et mot de passe avec le token CSRF, puis ouvre la page du compte', async () => {
    const fetchMock = renderAt('/login', {
      routes: { 'POST /api/auth/login': () => jsonResponse(TEST_USER) },
    })
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' })

    fill('Email', '  ashley@example.com ')
    fill('Password', 'correct horse battery')
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    // Redirection vers /account, qui affiche le compte reçu
    expect(await screen.findByRole('heading', { level: 1, name: /My account/ })).toBeInTheDocument()
    expect(screen.getByText('ashley@example.com')).toBeInTheDocument()

    const [[, options]] = callsTo(fetchMock, '/api/auth/login')
    expect(options.method).toBe('POST')
    // Le cookie XSRF-TOKEN recopié dans l'en-tête : sans lui, le back répondrait 403
    expect(options.headers['X-XSRF-TOKEN']).toBe('test-csrf-token')
    // Email sans les espaces autour
    expect(JSON.parse(options.body)).toEqual({ email: 'ashley@example.com', password: 'correct horse battery' })
  })

  it('affiche le message du back pour un mauvais mot de passe, et reste sur la page', async () => {
    renderAt('/login', {
      routes: { 'POST /api/auth/login': () => problemResponse(401, 'Invalid email or password.') },
    })
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' })

    fill('Email', 'ashley@example.com')
    fill('Password', 'wrong password')
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.')
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument()
    // Le bouton est de nouveau utilisable
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
  })

  it('affiche le message du back après trop de tentatives (429)', async () => {
    renderAt('/login', {
      routes: { 'POST /api/auth/login': () => problemResponse(429, 'Too many attempts. Try again later.') },
    })
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' })

    fill('Email', 'ashley@example.com')
    fill('Password', 'whatever')
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts. Try again later.')
  })

  it("affiche un message général quand le back ne répond pas, sans détail technique", async () => {
    renderAt('/login', {
      routes: { 'POST /api/auth/login': () => new Response('Bad gateway', { status: 502 }) },
    })
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' })

    fill('Email', 'ashley@example.com')
    fill('Password', 'whatever')
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again later.')
  })

  it("n'envoie rien si un champ est vide, et dit lequel", async () => {
    const fetchMock = renderAt('/login')
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' })

    fill('Email', 'ashley@example.com')
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
    // Le message est relié au champ (aria-describedby) : un lecteur d'écran le lit avec le champ
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Must not be blank.')
    expect(callsTo(fetchMock, '/api/auth/login')).toHaveLength(0)
  })

  it('redirige un utilisateur déjà connecté vers son compte', async () => {
    renderAt('/login', { me: TEST_USER })
    expect(await screen.findByRole('heading', { level: 1, name: /My account/ })).toBeInTheDocument()
  })
})

describe('LoginPage : inscription', () => {
  it('vérifie les règles avant envoi : 12 caractères, octets, confirmation, conditions', async () => {
    const fetchMock = renderAt('/login?tab=signup')
    await screen.findByRole('heading', { level: 1, name: 'Create your account' })

    fillSignup({ username: 'a b', password: 'elevenchars', terms: false })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByLabelText('Username')).toHaveAccessibleDescription(
      'Must be 3 to 30 characters: letters, digits, hyphens and underscores.')
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Must be at least 12 characters.')
    expect(screen.getByLabelText(/I agree to the Terms/))
      .toHaveAccessibleDescription('You must accept the Terms and Privacy Policy.')

    // Chaque champ en erreur est marqué aria-invalid="true" (annoncé « invalide » par un lecteur d'écran),
    // y compris la case à cocher ; les champs corrects n'ont pas l'attribut
    expect(screen.getByLabelText('Username')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText(/I agree to the Terms/)).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByLabelText('Confirm password')).not.toHaveAttribute('aria-invalid')

    // 37 "é" : 37 caractères, mais 74 octets (limite de BCrypt : 72)
    fill('Password', 'é'.repeat(37))
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(/must not exceed 72 bytes/i)

    // Mot de passe valide mais confirmation différente
    fill('Password', 'correct horse battery')
    fill('Confirm password', 'correct horse batterie')
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByLabelText('Confirm password')).toHaveAccessibleDescription('Passwords do not match.')

    expect(callsTo(fetchMock, '/api/auth/register')).toHaveLength(0)
  })

  it("envoie l'inscription sans la confirmation, puis passe sur Log in avec l'email rempli", async () => {
    const message = 'Thanks for signing up. You can now log in with your email and password.'
    const fetchMock = renderAt('/login?tab=signup', {
      routes: { 'POST /api/auth/register': () => jsonResponse({ message }, 201) },
    })
    await screen.findByRole('heading', { level: 1, name: 'Create your account' })

    fillSignup({ password: 'Château🎮Cendrillon🎮' })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('status')).toHaveTextContent(message)
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('ashley@example.com')

    const [[, options]] = callsTo(fetchMock, '/api/auth/register')
    expect(options.headers['X-XSRF-TOKEN']).toBe('test-csrf-token')
    expect(JSON.parse(options.body)).toEqual({
      username: 'ashley', email: 'ashley@example.com', password: 'Château🎮Cendrillon🎮', acceptTerms: true,
    })
  })

  it('affiche sous chaque champ les erreurs renvoyées par le back (400)', async () => {
    renderAt('/login?tab=signup', {
      routes: {
        'POST /api/auth/register': () => problemResponse(400, 'Invalid request.', { email: 'must be a well-formed email address' }),
      },
    })
    await screen.findByRole('heading', { level: 1, name: 'Create your account' })

    fillSignup({ email: 'not-an-email' })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    await waitFor(() => expect(screen.getByLabelText('Email'))
      .toHaveAccessibleDescription('Must be a well-formed email address.'))
    // Une erreur venue du back marque aussi le champ
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('met le message « pseudo déjà pris » (409) sous le champ Username', async () => {
    renderAt('/login?tab=signup', {
      routes: { 'POST /api/auth/register': () => problemResponse(409, 'This username is already taken.') },
    })
    await screen.findByRole('heading', { level: 1, name: 'Create your account' })

    fillSignup()
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    await waitFor(() => expect(screen.getByLabelText('Username'))
      .toHaveAccessibleDescription('This username is already taken.'))
  })
})

describe('Pages réservées', () => {
  it('envoie un visiteur de /account vers /login, puis le ramène sur /account après la connexion', async () => {
    renderAt('/account', {
      routes: { 'POST /api/auth/login': () => jsonResponse(TEST_USER) },
    })

    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument()
    fill('Email', 'ashley@example.com')
    fill('Password', 'correct horse battery')
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('heading', { level: 1, name: /My account/ })).toBeInTheDocument()
  })

  it("revient sur la page d'où l'on vient (state.from), pas seulement sur /account", async () => {
    renderAt({ pathname: '/login', state: { from: '/silver-palace' } }, {
      routes: { 'POST /api/auth/login': () => jsonResponse(TEST_USER) },
    })
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' })

    fill('Email', 'ashley@example.com')
    fill('Password', 'correct horse battery')
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    // Page du jeu : son fil d'Ariane
    await waitFor(() => expect(screen.getByRole('navigation', { name: 'Breadcrumb' }))
      .toHaveTextContent('Gamebase / Silver Palace'))
  })
})
