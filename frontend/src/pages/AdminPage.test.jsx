import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import UserProvider from '../components/UserProvider.jsx'
import { accountFetchMock, problemResponse, TEST_USER } from '../testData.js'

const ADMIN_USER = { ...TEST_USER, username: 'admin-ashley', role: 'ADMIN' }

// me : l'utilisateur renvoyé par GET /api/me (null = visiteur)
function renderAt(path, me, routes) {
  const fetchMock = accountFetchMock({ me, routes })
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

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AdminPage', () => {
  it('affiche les jeux disponibles et leurs catégories pour un ADMIN', async () => {
    const fetchMock = renderAt('/admin', ADMIN_USER)

    expect(await screen.findByRole('heading', { level: 1, name: /Admin/ })).toBeInTheDocument()
    // Silver Palace et ses 5 catégories, dans l'ordre de l'API
    const section = await screen.findByRole('region', { name: 'Silver Palace' })
    expect(section).toBeInTheDocument()
    expect(await within(section).findByRole('link', { name: /Weapons/ })).toHaveAttribute('href', '/admin/silver-palace/weapons')
    expect(within(section).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'CharactersProfiles, skills & builds', 'WeaponsMysteries, 3★ to 5★', 'ArtefactsSets and effects',
      'EpiphaniesEvery epiphany card', 'CatalystsMaterials & sources',
    ])
    // Un jeu « Coming soon » n'a rien à administrer : ni section, ni appel à l'API
    expect(screen.queryByRole('region', { name: 'Genshin Impact' })).not.toBeInTheDocument()
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/games/genshin-impact')
  })

  it('affiche un message si un jeu ne se charge pas', async () => {
    renderAt('/admin', ADMIN_USER, {
      'GET /api/games/silver-palace': () => problemResponse(500, 'Server error.'),
    })

    expect(await screen.findByText('Could not load this game. Please try again later.')).toBeInTheDocument()
  })

  it('affiche la page 404 à un connecté qui n\'est pas ADMIN, sans charger les jeux', async () => {
    const fetchMock = renderAt('/admin', TEST_USER)

    expect(await screen.findByRole('heading', { name: /Page not found/ })).toBeInTheDocument()
    // Rien ne dit que la page existe
    expect(screen.queryByRole('heading', { level: 1, name: /Admin/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/access denied|forbidden|admin/i)).not.toBeInTheDocument()
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/games/silver-palace')
  })

  it('affiche aussi la page 404 à un visiteur, sans l\'envoyer sur la connexion', async () => {
    const fetchMock = renderAt('/admin', null)

    expect(await screen.findByRole('heading', { name: /Page not found/ })).toBeInTheDocument()
    // Pas de redirection vers /login : elle révélerait qu'une page existe à cette adresse
    expect(screen.queryByRole('tab', { name: 'Log in' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1, name: /Admin/ })).not.toBeInTheDocument()
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/games/silver-palace')
  })

  it('montre le lien « Admin » dans « My account » seulement à un ADMIN', async () => {
    renderAt('/account', ADMIN_USER)
    expect(await screen.findByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
  })

  it("ne montre pas le lien « Admin » à un compte USER", async () => {
    renderAt('/account', TEST_USER)
    await screen.findByRole('heading', { level: 1, name: /My account/ })
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  })
})
