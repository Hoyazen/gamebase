import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import UserProvider from '../components/UserProvider.jsx'
import {
  accountFetchMock, ADMIN_BLOODBATH, ADMIN_USER, clearCsrfCookie, emptyResponse, jsonResponse, pageCalls,
  problemResponse, setCsrfCookie, TEST_USER, WEAPONS,
} from '../testData.js'

const API = '/api/admin/games/silver-palace/weapons'

// routes : réponses du faux back en plus, par "MÉTHODE /api/chemin" (voir accountFetchMock).
// La liste des armes et la fiche Bloodbath (route admin) sont toujours là.
function renderAt(path, routes = {}, me = ADMIN_USER) {
  const fetchMock = accountFetchMock({
    me,
    routes: {
      'GET /api/games/silver-palace/weapons': () => jsonResponse(WEAPONS),
      [`GET ${API}/bloodbath`]: () => jsonResponse(ADMIN_BLOODBATH),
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

// Les appels faits avec une méthode et une adresse ("POST", "/api/admin/...")
function callsTo(fetchMock, method, url) {
  return fetchMock.mock.calls.filter(([callUrl, options = {}]) =>
    callUrl === url && (options.method ?? 'GET') === method)
}

function type(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

beforeEach(() => {
  setCsrfCookie()
})

afterEach(() => {
  vi.unstubAllGlobals()
  clearCsrfCookie()
})

describe('AdminEntryPage (création)', () => {
  it('crée la fiche avec le token CSRF, puis ouvre sa page de modification', async () => {
    const created = { ...ADMIN_BLOODBATH, slug: 'new-blade', name: 'The New Blade', shortName: null, version: 0 }
    const fetchMock = renderAt('/admin/silver-palace/weapons/new', {
      [`POST ${API}`]: () => jsonResponse(created, 201),
      [`GET ${API}/new-blade`]: () => jsonResponse(created),
    })
    expect(await screen.findByRole('heading', { level: 1, name: /New weapon/ })).toBeInTheDocument()

    type('Slug', 'new-blade')
    // Le chemin de l'image suit le slug (convention du projet)
    expect(screen.getByLabelText('Image')).toHaveValue('/images/silver-palace/weapons/new-blade.webp')
    type('Name', 'The New Blade')
    type('Rarity', '4')
    fireEvent.click(screen.getByRole('button', { name: 'Create entry' }))

    // Page de modification de la nouvelle fiche, avec le message
    expect(await screen.findByRole('status')).toHaveTextContent('Entry created.')
    expect(screen.getByRole('heading', { level: 1, name: /The New Blade/ })).toBeInTheDocument()

    const [[, options]] = callsTo(fetchMock, 'POST', API)
    expect(options.headers['X-XSRF-TOKEN']).toBe('test-csrf-token')
    expect(JSON.parse(options.body)).toEqual({
      slug: 'new-blade', name: 'The New Blade', shortName: null, rarity: 4,
      image: '/images/silver-palace/weapons/new-blade.webp', releaseDate: null, data: {},
    })
  })

  it('refuse un JSON invalide avant l\'envoi, avec le message sous la zone JSON', async () => {
    const fetchMock = renderAt('/admin/silver-palace/weapons/new')
    await screen.findByRole('heading', { level: 1, name: /New weapon/ })

    type('Slug', 'new-blade')
    type('Name', 'The New Blade')
    type('Data (JSON)', '{ "stats": [ }')
    fireEvent.click(screen.getByRole('button', { name: 'Create entry' }))

    const data = screen.getByLabelText('Data (JSON)')
    expect(data).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText(/^Data must be valid JSON/)).toBeInTheDocument()
    expect(callsTo(fetchMock, 'POST', API)).toHaveLength(0)
  })

  it('affiche les erreurs 400 du back sous leurs champs, avec le chemin de l\'erreur dans data', async () => {
    renderAt('/admin/silver-palace/weapons/new', {
      [`POST ${API}`]: () => problemResponse(400, 'Invalid request.', {
        data: "levelStats[1].values: keys must contain only letters, digits, '_' and '-' (max 64)",
        image: 'must be a path like /images/<game>/<folder>/<name>.webp',
      }),
    })
    await screen.findByRole('heading', { level: 1, name: /New weapon/ })

    type('Slug', 'new-blade')
    type('Name', 'The New Blade')
    fireEvent.click(screen.getByRole('button', { name: 'Create entry' }))

    // Le chemin est gardé tel quel (sans majuscule ajoutée) pour qu'on le retrouve dans le JSON
    expect(await screen.findByText(/^levelStats\[1\]\.values: keys must contain only letters/)).toBeInTheDocument()
    expect(screen.getByText('Must be a path like /images/<game>/<folder>/<name>.webp.')).toBeInTheDocument()
  })

  it('affiche le 409 « slug déjà pris » sous le champ Slug', async () => {
    renderAt('/admin/silver-palace/weapons/new', {
      [`POST ${API}`]: () => problemResponse(409, 'An entry with this slug already exists in this category.'),
    })
    await screen.findByRole('heading', { level: 1, name: /New weapon/ })

    type('Slug', 'bloodbath')
    type('Name', 'Another Bloodbath')
    fireEvent.click(screen.getByRole('button', { name: 'Create entry' }))

    expect(await screen.findByText('An entry with this slug already exists in this category.')).toBeInTheDocument()
    expect(screen.getByLabelText('Slug')).toHaveAttribute('aria-invalid', 'true')
  })

  it('copie le contenu d\'une autre fiche de la catégorie (« Copy structure from… »)', async () => {
    renderAt('/admin/silver-palace/weapons/new')
    await screen.findByRole('heading', { level: 1, name: /New weapon/ })

    fireEvent.change(await screen.findByLabelText('Copy structure from…'), { target: { value: 'bloodbath' } })
    fireEvent.click(screen.getByRole('button', { name: 'Copy data' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Data copied from The Bloodbath Mystery.')
    expect(JSON.parse(screen.getByLabelText('Data (JSON)').value)).toEqual(ADMIN_BLOODBATH.data)
  })
})

describe('AdminEntryPage (modification)', () => {
  it('remplit le formulaire, puis envoie la version lue et reprend la nouvelle', async () => {
    let version = 3
    const fetchMock = renderAt('/admin/silver-palace/weapons/bloodbath/edit', {
      // Le back renvoie la fiche enregistrée avec sa version augmentée
      [`PUT ${API}/bloodbath`]: (options) => {
        version += 1
        return jsonResponse({ ...ADMIN_BLOODBATH, ...JSON.parse(options.body), version })
      },
    })

    expect(await screen.findByLabelText('Name')).toHaveValue('The Bloodbath Mystery')
    // Pas de champ slug : il ne change plus
    expect(screen.queryByLabelText('Slug')).not.toBeInTheDocument()
    expect(JSON.parse(screen.getByLabelText('Data (JSON)').value)).toEqual(ADMIN_BLOODBATH.data)
    expect(screen.getByRole('link', { name: 'View entry' })).toHaveAttribute('href', '/silver-palace/weapons/bloodbath')

    type('Short name', 'Blood')
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Changes saved.')

    // Deuxième enregistrement : la nouvelle version (4) est envoyée, pas un faux conflit
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(callsTo(fetchMock, 'PUT', `${API}/bloodbath`)).toHaveLength(2))

    const [first, second] = callsTo(fetchMock, 'PUT', `${API}/bloodbath`).map(([, options]) => options)
    expect(first.headers['X-XSRF-TOKEN']).toBe('test-csrf-token')
    expect(JSON.parse(first.body)).toMatchObject({ version: 3, shortName: 'Blood', rarity: 5 })
    expect(JSON.parse(first.body)).not.toHaveProperty('slug')
    expect(JSON.parse(second.body).version).toBe(4)
  })

  it('affiche le 409 « fiche modifiée par quelqu\'un d\'autre » et la recharge sur demande', async () => {
    const fetchMock = renderAt('/admin/silver-palace/weapons/bloodbath/edit', {
      [`PUT ${API}/bloodbath`]: () => problemResponse(409, 'This entry was changed by someone else. Reload it.'),
    })
    await screen.findByLabelText('Name')

    type('Name', 'My change')
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This entry was changed by someone else. Reload it.')
    fireEvent.click(screen.getByRole('button', { name: /Reload entry/ }))

    // La fiche est relue : le formulaire reprend la valeur de la base
    await waitFor(() => expect(callsTo(fetchMock, 'GET', `${API}/bloodbath`)).toHaveLength(2))
    expect(await screen.findByLabelText('Name')).toHaveValue('The Bloodbath Mystery')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('supprime en deux temps, avec le token CSRF, puis revient à la liste avec un message', async () => {
    const fetchMock = renderAt('/admin/silver-palace/weapons/bloodbath/edit', {
      [`DELETE ${API}/bloodbath`]: () => emptyResponse(),
    })
    await screen.findByLabelText('Name')

    const toggle = screen.getByRole('button', { name: 'Delete this entry' })
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    // La confirmation rappelle ce qui sera perdu, et le focus va sur « Cancel »
    expect(screen.getByText(/removed from every user's favorites and from the tier lists/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    // Rien n'est supprimé au premier clic
    expect(callsTo(fetchMock, 'DELETE', `${API}/bloodbath`)).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Delete permanently' }))

    expect(await screen.findByRole('status')).toHaveTextContent('The Bloodbath Mystery was deleted.')
    expect(screen.getByRole('heading', { level: 1, name: /Weapons/ })).toBeInTheDocument()
    const [[, options]] = callsTo(fetchMock, 'DELETE', `${API}/bloodbath`)
    expect(options.headers['X-XSRF-TOKEN']).toBe('test-csrf-token')
  })

  it('« Cancel » ferme la confirmation et rend le focus au bouton', async () => {
    renderAt('/admin/silver-palace/weapons/bloodbath/edit')
    await screen.findByLabelText('Name')

    const toggle = screen.getByRole('button', { name: 'Delete this entry' })
    fireEvent.click(toggle)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('button', { name: 'Delete permanently' })).not.toBeInTheDocument()
    expect(toggle).toHaveFocus()
  })

  it('affiche la page 404 pour une fiche inconnue', async () => {
    renderAt('/admin/silver-palace/weapons/unknown/edit', {
      [`GET ${API}/unknown`]: () => problemResponse(404, 'Entry not found.'),
    })
    expect(await screen.findByRole('heading', { name: /Page not found/ })).toBeInTheDocument()
  })

  it('affiche la page 404 à un compte USER, sans appeler l\'API admin', async () => {
    const fetchMock = renderAt('/admin/silver-palace/weapons/bloodbath/edit', {}, TEST_USER)

    expect(await screen.findByRole('heading', { name: /Page not found/ })).toBeInTheDocument()
    expect(within(document.body).queryByLabelText('Data (JSON)')).not.toBeInTheDocument()
    expect(pageCalls(fetchMock).some((url) => url.startsWith('/api/admin'))).toBe(false)
  })
})
