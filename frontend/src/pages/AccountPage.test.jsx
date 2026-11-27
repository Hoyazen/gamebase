import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import UserProvider from '../components/UserProvider.jsx'
import {
  accountFetchMock, clearCsrfCookie, emptyResponse, problemResponse, setCsrfCookie, TEST_USER,
} from '../testData.js'

function renderAccount(fetchOptions) {
  const fetchMock = accountFetchMock({ me: TEST_USER, ...fetchOptions })
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter initialEntries={['/account']}>
      <UserProvider>
        <AppRoutes />
      </UserProvider>
    </MemoryRouter>,
  )
  return fetchMock
}

// Remplit le formulaire "Change password" (la confirmation est égale au nouveau mot de passe)
function fillPasswords(current, next) {
  fireEvent.change(screen.getByLabelText('Current password'), { target: { value: current } })
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: next } })
  fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: next } })
}

beforeEach(() => {
  setCsrfCookie()
})

afterEach(() => {
  vi.unstubAllGlobals()
  clearCsrfCookie()
})

describe('AccountPage', () => {
  it("affiche le pseudo, l'email et la date d'inscription", async () => {
    renderAccount()

    expect(await screen.findByRole('heading', { level: 1, name: /My account/ })).toBeInTheDocument()
    expect(screen.getByText('ashley')).toBeInTheDocument()
    expect(screen.getByText('ashley@example.com')).toBeInTheDocument()
    expect(screen.getByText('Nov 26, 2026')).toBeInTheDocument()
  })

  it("déconnecte avec le token CSRF, puis revient à l'accueil en visiteur", async () => {
    const fetchMock = renderAccount()
    await screen.findByRole('heading', { level: 1, name: /My account/ })

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))

    // Accueil, et l'icône du compte mène de nouveau vers la connexion
    await waitFor(() => expect(screen.getAllByRole('link', { name: 'Account' })[0]).toHaveAttribute('href', '/login'))
    expect(screen.queryByRole('heading', { level: 1, name: /My account/ })).not.toBeInTheDocument()

    const logoutCall = fetchMock.mock.calls.find(([url]) => url === '/api/auth/logout')
    expect(logoutCall[1].method).toBe('POST')
    expect(logoutCall[1].headers['X-XSRF-TOKEN']).toBe('test-csrf-token')
  })

  // ----- Changer de mot de passe -----

  it('change le mot de passe avec le token CSRF, puis vide les champs et le confirme', async () => {
    const fetchMock = renderAccount({
      routes: { 'PUT /api/me/password': () => emptyResponse() },
    })
    await screen.findByRole('heading', { level: 1, name: /My account/ })

    fillPasswords('old password', 'a brand new passphrase')
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Your password has been changed.')
    // Les mots de passe ne restent pas dans la page
    expect(screen.getByLabelText('Current password')).toHaveValue('')
    expect(screen.getByLabelText('New password')).toHaveValue('')

    const call = fetchMock.mock.calls.find(([url]) => url === '/api/me/password')
    expect(call[1].method).toBe('PUT')
    expect(call[1].headers['X-XSRF-TOKEN']).toBe('test-csrf-token')
    // La confirmation n'est pas envoyée
    expect(JSON.parse(call[1].body)).toEqual({ currentPassword: 'old password', newPassword: 'a brand new passphrase' })
  })

  it('affiche sous le champ que le mot de passe actuel est faux', async () => {
    renderAccount({
      routes: {
        'PUT /api/me/password': () => problemResponse(400, 'Invalid request.', { currentPassword: 'incorrect password' }),
      },
    })
    await screen.findByRole('heading', { level: 1, name: /My account/ })

    fillPasswords('wrong password', 'a brand new passphrase')
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }))

    const field = screen.getByLabelText('Current password')
    await waitFor(() => expect(field).toHaveAttribute('aria-invalid', 'true'))
    expect(field).toHaveAccessibleDescription('Incorrect password.')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it("vérifie le nouveau mot de passe avant l'envoi", async () => {
    const fetchMock = renderAccount()
    await screen.findByRole('heading', { level: 1, name: /My account/ })

    fillPasswords('old password', 'short')
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }))

    expect(screen.getByLabelText('New password')).toHaveAccessibleDescription('Must be at least 12 characters.')
    expect(fetchMock.mock.calls.find(([url]) => url === '/api/me/password')).toBeUndefined()
  })

  // ----- Supprimer son compte -----

  it('ne supprime rien au premier clic : il faut redonner son mot de passe', async () => {
    renderAccount()
    await screen.findByRole('heading', { level: 1, name: /My account/ })

    const toggle = screen.getByRole('button', { name: 'Delete my account' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByLabelText('Enter your password to confirm')).not.toBeInTheDocument()

    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    // Le focus va directement au champ du mot de passe
    expect(screen.getByLabelText('Enter your password to confirm')).toHaveFocus()

    // "Cancel" referme le formulaire et rend le focus au bouton
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByLabelText('Enter your password to confirm')).not.toBeInTheDocument()
    expect(toggle).toHaveFocus()
  })

  it("supprime le compte avec le mot de passe, puis revient à l'accueil en visiteur", async () => {
    const fetchMock = renderAccount({
      routes: { 'DELETE /api/me': () => emptyResponse() },
    })
    await screen.findByRole('heading', { level: 1, name: /My account/ })

    fireEvent.click(screen.getByRole('button', { name: 'Delete my account' }))
    fireEvent.change(screen.getByLabelText('Enter your password to confirm'), { target: { value: 'my password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Delete permanently' }))

    await waitFor(() => expect(screen.getAllByRole('link', { name: 'Account' })[0]).toHaveAttribute('href', '/login'))
    expect(screen.queryByRole('heading', { level: 1, name: /My account/ })).not.toBeInTheDocument()

    const call = fetchMock.mock.calls.find(([url, options]) => url === '/api/me' && options?.method === 'DELETE')
    expect(call[1].headers['X-XSRF-TOKEN']).toBe('test-csrf-token')
    // Le mot de passe est dans le corps, jamais dans l'adresse
    expect(JSON.parse(call[1].body)).toEqual({ password: 'my password' })
  })

  it('garde le compte et affiche l\'erreur si le mot de passe est faux', async () => {
    renderAccount({
      routes: { 'DELETE /api/me': () => problemResponse(400, 'Invalid request.', { password: 'incorrect password' }) },
    })
    await screen.findByRole('heading', { level: 1, name: /My account/ })

    fireEvent.click(screen.getByRole('button', { name: 'Delete my account' }))
    fireEvent.change(screen.getByLabelText('Enter your password to confirm'), { target: { value: 'wrong' } })
    fireEvent.click(screen.getByRole('button', { name: 'Delete permanently' }))

    const field = screen.getByLabelText('Enter your password to confirm')
    await waitFor(() => expect(field).toHaveAccessibleDescription('Incorrect password.'))
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('heading', { level: 1, name: /My account/ })).toBeInTheDocument()
  })

  it('affiche le message du back après trop d\'essais (429)', async () => {
    renderAccount({
      routes: { 'DELETE /api/me': () => problemResponse(429, 'Too many attempts. Try again later.') },
    })
    await screen.findByRole('heading', { level: 1, name: /My account/ })

    fireEvent.click(screen.getByRole('button', { name: 'Delete my account' }))
    fireEvent.change(screen.getByLabelText('Enter your password to confirm'), { target: { value: 'my password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Delete permanently' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts. Try again later.')
  })

  it('reste connecté et le dit si la déconnexion échoue', async () => {
    renderAccount({
      routes: { 'POST /api/auth/logout': () => problemResponse(500, 'Internal Server Error') },
    })
    await screen.findByRole('heading', { level: 1, name: /My account/ })

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not log out. Please try again.')
    expect(screen.getByRole('heading', { level: 1, name: /My account/ })).toBeInTheDocument()
  })
})
