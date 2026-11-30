import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import UserProvider from '../components/UserProvider.jsx'
import { accountFetchMock, ADMIN_USER, jsonResponse, pageCalls, TEST_USER, WEAPONS } from '../testData.js'

// La liste des armes, avec une date de modification sur Bloodbath (les autres viennent du jeu d'essai)
const ADMIN_WEAPONS = WEAPONS.map((weapon) => ({
  ...weapon, updatedAt: weapon.slug === 'bloodbath' ? '2026-11-28T10:00:00Z' : null,
}))

function renderAt(path, me = ADMIN_USER) {
  const fetchMock = accountFetchMock({
    me,
    routes: {
      'GET /api/games/silver-palace/weapons': () => jsonResponse(ADMIN_WEAPONS),
      // Journal (4d) et contrôle de cohérence (4e) de /admin, vides ici
      'GET /api/admin/audit': () => jsonResponse([]),
      'GET /api/admin/consistency': () => jsonResponse({
        entriesChecked: 0, documentsChecked: 0, orphanDocuments: [], entriesWithoutDocument: [],
      }),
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

describe('AdminCategoryPage', () => {
  it('affiche les fiches en tableau : nom, slug, rareté, date et lien de modification', async () => {
    renderAt('/admin/silver-palace/weapons')

    expect(await screen.findByRole('heading', { level: 1, name: /Weapons/ })).toBeInTheDocument()
    const table = await screen.findByRole('table')
    // Une ligne d'en-tête et une ligne par arme, dans l'ordre de l'API
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(4)

    const bloodbath = rows[0]
    expect(within(bloodbath).getByText('The Bloodbath Mystery')).toBeInTheDocument()
    expect(within(bloodbath).getByText('bloodbath')).toBeInTheDocument()
    expect(within(bloodbath).getByText('5★')).toBeInTheDocument()
    expect(within(bloodbath).getByText('Nov 28, 2026')).toBeInTheDocument()
    expect(within(bloodbath).getByRole('link', { name: 'Edit The Bloodbath Mystery' }))
      .toHaveAttribute('href', '/admin/silver-palace/weapons/bloodbath/edit')
    // Une fiche jamais modifiée par l'admin
    expect(within(rows[1]).getByText('Never')).toBeInTheDocument()

    // Chaque cellule porte le nom de sa colonne (affiché devant la valeur sur téléphone)
    expect(within(bloodbath).getByText('Nov 28, 2026').closest('td')).toHaveAttribute('data-label', 'Last updated')

    expect(screen.getByRole('link', { name: 'New entry' })).toHaveAttribute('href', '/admin/silver-palace/weapons/new')
  })

  it('cherche dans le nom et dans le slug', async () => {
    renderAt('/admin/silver-palace/weapons')
    const table = await screen.findByRole('table')

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search a weapon' }), { target: { value: 'bitter' } })
    expect(within(table).getAllByRole('row')).toHaveLength(2)
    expect(screen.getByText('of 4 weapons', { exact: false })).toHaveTextContent('1 of 4 weapons')

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search a weapon' }), { target: { value: 'nothing' } })
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByText('No weapon found')).toBeInTheDocument()
  })

  it('mène aux listes admin depuis /admin', async () => {
    renderAt('/admin')
    const section = await screen.findByRole('region', { name: 'Silver Palace' })
    expect(await within(section).findByRole('link', { name: /Weapons/ }))
      .toHaveAttribute('href', '/admin/silver-palace/weapons')
  })

  it('affiche la page 404 pour une catégorie inconnue', async () => {
    const fetchMock = renderAt('/admin/silver-palace/swords')

    expect(await screen.findByRole('heading', { name: /Page not found/ })).toBeInTheDocument()
    expect(pageCalls(fetchMock)).not.toContain('/api/games/silver-palace/swords')
  })

  it('affiche la page 404 à un compte USER, sans charger la liste', async () => {
    const fetchMock = renderAt('/admin/silver-palace/weapons', TEST_USER)

    expect(await screen.findByRole('heading', { name: /Page not found/ })).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(pageCalls(fetchMock)).not.toContain('/api/games/silver-palace/weapons')
  })
})
