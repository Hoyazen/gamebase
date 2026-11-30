import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { GAMES, jsonResponse } from '../testData.js'

// Pages Terms, Privacy Policy et Legal notice : publiques, sans appel à l'API en dehors de la liste
// des jeux (sidebar, footer).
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

describe('Pages légales', () => {
  it('Legal notice : éditeur, directeur de la publication et hébergeur (LCEN)', async () => {
    renderAt('/legal')

    expect(await screen.findByRole('heading', { level: 1, name: /Legal notice/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Publisher' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Publication director' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Host' })).toBeInTheDocument()
    // Dans le texte de la page (le footer a aussi un lien "Privacy Policy")
    expect(within(screen.getByRole('article')).getByRole('link', { name: 'Privacy Policy' }))
      .toHaveAttribute('href', '/privacy')
  })

  it('Privacy Policy : les deux cookies, strictement nécessaires, et les droits', async () => {
    renderAt('/privacy')

    expect(await screen.findByRole('heading', { level: 1, name: /Privacy Policy/ })).toBeInTheDocument()
    const table = screen.getByRole('table')
    const rows = within(table).getAllByRole('row')
    // Un titre et exactement deux cookies
    expect(rows).toHaveLength(3)
    expect(within(rows[1]).getByText('access_token')).toBeInTheDocument()
    expect(within(rows[2]).getByText('XSRF-TOKEN')).toBeInTheDocument()
    expect(screen.getByText('strictly necessary')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Your rights' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'www.cnil.fr (opens in a new tab)' }))
      .toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('Privacy Policy : chaque cellule du tableau porte le nom de sa colonne (mode carte sur téléphone)', async () => {
    renderAt('/privacy')

    const table = await screen.findByRole('table')
    // jsdom n'applique pas les @media : on vérifie ce dont le CSS a besoin, c'est-à-dire un vrai
    // tableau avec ses titres de colonnes, et le même titre dans le data-label de chaque cellule
    const headers = within(table).getAllByRole('columnheader').map((th) => th.textContent)
    expect(headers).toEqual(['Cookie', 'Purpose', 'Duration'])

    const bodyRows = within(table).getAllByRole('row').slice(1)
    expect(bodyRows).toHaveLength(2)
    for (const row of bodyRows) {
      const labels = within(row).getAllByRole('cell').map((td) => td.dataset.label)
      expect(labels).toEqual(headers)
    }
  })

  // Étape 5e : les durées annoncées sont celles appliquées sur le serveur (rotation des sauvegardes
  // dans deploy/backup.sh, journald pour les logs). Si l'une change, ce test rappelle de modifier la page.
  it('Privacy Policy : durées des sauvegardes (14 jours) et des logs (6 mois au plus)', async () => {
    renderAt('/privacy')

    await screen.findByRole('heading', { level: 1, name: /Privacy Policy/ })
    expect(screen.getByText(/each backup is deleted after 14 days at most/)).toBeInTheDocument()
    expect(screen.getByText('Server logs: 6 months at most.')).toBeInTheDocument()
  })

  it('Terms : la page existe et renvoie vers la Privacy Policy', async () => {
    renderAt('/terms')

    expect(await screen.findByRole('heading', { level: 1, name: /Terms/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Your account' })).toBeInTheDocument()
    expect(within(screen.getByRole('article')).getByRole('link', { name: 'Privacy Policy' }))
      .toHaveAttribute('href', '/privacy')
  })

  it('sont accessibles sans être connecté et ne demandent que la liste des jeux', async () => {
    const fetchMock = renderAt('/privacy')

    await screen.findByRole('heading', { level: 1, name: /Privacy Policy/ })
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/games'])
  })
})
