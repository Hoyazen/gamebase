import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { GAMES, jsonResponse, pageCalls } from '../testData.js'

// Teste la page de connexion dans le site : routes, SiteLayout et LoginPage ensemble.
// fetch est simulé : la sidebar et le footer reçoivent la liste des jeux (GET /api/games).
function renderAt(path) {
  const fetchMock = vi.fn(() => Promise.resolve(jsonResponse(GAMES)))
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('LoginPage', () => {
  it("s'ouvre sur l'onglet Log in, avec ses champs reliés à leur libellé", async () => {
    renderAt('/login')

    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Gamebase / Log in')
    expect(screen.getByRole('tab', { name: 'Log in' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Sign up' })).toHaveAttribute('aria-selected', 'false')

    // getByLabelText trouve le champ par son libellé : il échoue si le <label> n'est pas relié
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.getByLabelText('Remember me')).toHaveAttribute('type', 'checkbox')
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

  it("n'envoie rien quand on valide le formulaire (branché à l'étape 3)", async () => {
    const fetchMock = renderAt('/login')
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' })

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'player@example.com' } })
    // fireEvent renvoie false quand le code a appelé preventDefault : le navigateur n'envoie pas le formulaire
    const form = screen.getByRole('button', { name: 'Log in' }).closest('form')
    expect(fireEvent.submit(form)).toBe(false)

    // Toujours sur la page, et aucun appel à l'API en dehors de la liste des jeux
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument()
    expect(pageCalls(fetchMock)).toEqual([])
  })

  it('désactive le bouton Discord et ne crée aucun lien mort', async () => {
    renderAt('/login?tab=signup')
    await screen.findByRole('heading', { level: 1, name: 'Create your account' })

    expect(screen.getByRole('button', { name: /continue with discord/i })).toBeDisabled()
    // Terms et Privacy Policy n'ont pas encore de page : du texte, pas des liens
    expect(screen.queryByRole('link', { name: 'Terms' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Privacy Policy' })).not.toBeInTheDocument()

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
