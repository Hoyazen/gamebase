import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { accountFetchMock, TEST_USER } from '../testData.js'
import UserProvider from './UserProvider.jsx'

function renderAt(path, fetchOptions) {
  const fetchMock = accountFetchMock(fetchOptions)
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter initialEntries={[path]}>
      <UserProvider>
        <AppRoutes />
      </UserProvider>
    </MemoryRouter>,
  )
  return fetchMock
}

function meCalls(fetchMock) {
  return fetchMock.mock.calls.filter(([url]) => url === '/api/me')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('UserProvider', () => {
  it("appelle /api/me une seule fois, même en changeant de page et de mise en page", async () => {
    const fetchMock = renderAt('/', { me: TEST_USER })

    // Connecté : l'icône du compte porte le pseudo (sidebar mobile et top bar)
    expect((await screen.findAllByRole('link', { name: 'My account (ashley)' })).length).toBeGreaterThan(0)
    expect(meCalls(fetchMock)).toHaveLength(1)

    // Accueil (SiteLayout) -> page du jeu (GameLayout)
    const siteNav = screen.getByRole('navigation', { name: 'Games' })
    fireEvent.click(within(siteNav).getByRole('link', { name: /Silver Palace/ }))
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()

    // Toujours connecté, sans nouvel appel
    expect(screen.getAllByRole('link', { name: 'My account (ashley)' }).length).toBeGreaterThan(0)
    expect(meCalls(fetchMock)).toHaveLength(1)
  })

  it('considère un 401 de /api/me comme un visiteur, pas comme une erreur', async () => {
    renderAt('/')

    expect((await screen.findAllByRole('link', { name: 'Account' }))[0]).toHaveAttribute('href', '/login')
    expect(screen.queryByText(/Could not load/)).not.toBeInTheDocument()
  })
})
