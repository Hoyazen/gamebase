import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import UserProvider from '../components/UserProvider.jsx'
import { accountFetchMock, ADMIN_USER, jsonResponse, problemResponse, TEST_USER } from '../testData.js'

// Même forme que GET /api/admin/audit : du plus récent au plus ancien.
// Bloodbath a été modifiée ; old-blade a été créée puis supprimée (son événement le plus récent est DELETE).
const AUDIT_EVENTS = [
  { id: 3, username: 'admin-ashley', action: 'UPDATE', game: 'silver-palace', category: 'weapons', slug: 'bloodbath',
    changedFields: 'name, data', createdAt: '2026-11-28T18:30:00Z' },
  { id: 2, username: 'admin-ashley', action: 'DELETE', game: 'silver-palace', category: 'weapons', slug: 'old-blade',
    changedFields: null, createdAt: '2026-11-28T10:05:00Z' },
  { id: 1, username: 'former-admin', action: 'CREATE', game: 'silver-palace', category: 'weapons', slug: 'old-blade',
    changedFields: null, createdAt: '2026-11-27T09:00:00Z' },
]

// Même forme que GET /api/admin/consistency : bases cohérentes, toutes les fiches ont un document
const CONSISTENT = { entriesChecked: 2, documentsChecked: 2, orphanDocuments: [], entriesWithoutDocument: [] }

// Un document orphelin et deux fiches sans document (forme de GET /api/admin/consistency)
const INCONSISTENT = {
  entriesChecked: 110,
  documentsChecked: 22,
  orphanDocuments: [{ game: 'silver-palace', category: 'weapons', slug: 'ghost-blade' }],
  entriesWithoutDocument: [
    { game: 'silver-palace', category: 'catalysts', slug: 'ember' },
    { game: 'silver-palace', category: 'weapons', slug: 'iron-oath' },
  ],
}

// me : l'utilisateur renvoyé par GET /api/me (null = visiteur)
// routes : réponses en plus ; par défaut, le journal est vide et les bases sont cohérentes
function renderAt(path, me, routes) {
  const fetchMock = accountFetchMock({
    me,
    routes: {
      'GET /api/admin/audit': () => jsonResponse([]),
      'GET /api/admin/consistency': () => jsonResponse(CONSISTENT),
      ...routes,
    },
  })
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
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/admin/audit')
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/admin/consistency')
  })

  // ----- Recent changes (4d) -----

  it('affiche les derniers changements : date, admin, action, fiche et champs modifiés', async () => {
    renderAt('/admin', ADMIN_USER, { 'GET /api/admin/audit': () => jsonResponse(AUDIT_EVENTS) })

    const section = await screen.findByRole('region', { name: 'Recent changes' })
    const rows = within(await within(section).findByRole('table')).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(3)

    // Le plus récent d'abord, avec l'heure en UTC
    expect(within(rows[0]).getByText('Nov 28, 2026, 18:30 UTC')).toBeInTheDocument()
    expect(within(rows[0]).getByText('Edited')).toBeInTheDocument()
    expect(within(rows[0]).getByText('name, data')).toBeInTheDocument()
    expect(within(rows[0]).getByRole('link', { name: 'bloodbath' }))
      .toHaveAttribute('href', '/admin/silver-palace/weapons/bloodbath/edit')

    // Fiche supprimée : plus de lien (il mènerait à une 404), ni sur sa suppression ni sur sa création
    expect(within(rows[1]).getByText('Deleted')).toBeInTheDocument()
    expect(within(rows[1]).queryByRole('link')).not.toBeInTheDocument()
    expect(within(rows[2]).queryByRole('link')).not.toBeInTheDocument()
    // Le pseudo recopié reste affiché, même pour un ancien admin
    expect(within(rows[2]).getByText('former-admin')).toBeInTheDocument()
  })

  it('dit quand le journal est vide', async () => {
    renderAt('/admin', ADMIN_USER)
    expect(await screen.findByText('No changes yet.')).toBeInTheDocument()
  })

  it('affiche un message si le journal ne se charge pas', async () => {
    renderAt('/admin', ADMIN_USER, { 'GET /api/admin/audit': () => problemResponse(500, 'Server error.') })
    expect(await screen.findByText('Could not load the recent changes. Please try again later.')).toBeInTheDocument()
  })

  // ----- Data consistency (4e) -----

  it('dit quand les deux bases sont cohérentes', async () => {
    renderAt('/admin', ADMIN_USER)

    const section = await screen.findByRole('region', { name: 'Data consistency' })
    expect(await within(section).findByText(/Compared 2 entries in PostgreSQL with 2 detail documents in MongoDB/))
      .toBeInTheDocument()
    expect(within(section).getByText('No orphan document: every MongoDB document has its entry.')).toBeInTheDocument()
    expect(within(section).getByText('Every entry has a MongoDB document.')).toBeInTheDocument()
    expect(within(section).queryByRole('table')).not.toBeInTheDocument()
  })

  it('liste les documents orphelins sans lien, et les fiches sans document avec un lien vers leur modification', async () => {
    renderAt('/admin', ADMIN_USER, { 'GET /api/admin/consistency': () => jsonResponse(INCONSISTENT) })

    const section = await screen.findByRole('region', { name: 'Data consistency' })
    expect(await within(section).findByText('1 orphan document')).toBeInTheDocument()

    // Orphelin : une ligne du tableau, avec le nom de la colonne pour la version téléphone, et pas de lien
    // (la fiche n'existe pas, un lien mènerait à une 404)
    const table = within(section).getByRole('table', { name: 'Orphan documents' })
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(1)
    expect(within(rows[0]).getByText('ghost-blade').closest('td')).toHaveAttribute('data-label', 'Slug')
    expect(within(table).queryByRole('link')).not.toBeInTheDocument()

    // Fiches sans document : repliées par défaut (souvent normal), chacune mène à sa page de modification
    const details = within(section).getByText('2 entries without a MongoDB document').closest('details')
    expect(details).not.toHaveAttribute('open')
    expect(within(details).getByRole('link', { name: 'iron-oath', hidden: true }))
      .toHaveAttribute('href', '/admin/silver-palace/weapons/iron-oath/edit')
  })

  it('affiche un message si le contrôle de cohérence échoue', async () => {
    renderAt('/admin', ADMIN_USER, { 'GET /api/admin/consistency': () => problemResponse(500, 'Server error.') })
    expect(await screen.findByText('Could not run the consistency check. Please try again later.')).toBeInTheDocument()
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
