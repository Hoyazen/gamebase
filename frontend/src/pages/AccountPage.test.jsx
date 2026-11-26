import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import UserProvider from '../components/UserProvider.jsx'
import {
  accountFetchMock, clearCsrfCookie, problemResponse, setCsrfCookie, TEST_USER,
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
