import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { GAMES, jsonResponse } from '../testData.js'

// Teste l'accueil tel qu'il s'affiche dans le site : routes, SiteLayout et HomePage ensemble.
// fetch est simulé : la réponse de l'API est choisie par chaque test.
// clone() : une Response ne se lit qu'une fois, chaque appel reçoit donc sa propre copie.
function renderHome(response) {
  const fetchMock = vi.fn(() => Promise.resolve(response.clone()))
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter initialEntries={['/']}>
      <AppRoutes />
    </MemoryRouter>,
  )
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('SiteLayout', () => {
  it("reste sur l'accueil (plus de redirection) et charge seulement la liste des jeux", async () => {
    const fetchMock = renderHome(jsonResponse(GAMES))

    // La sidebar de l'accueil apparaît quand la réponse arrive
    expect(await screen.findByRole('navigation', { name: 'Games' })).toBeInTheDocument()
    // findBy : la page d'accueil arrive un peu après la sidebar (son fichier est chargé à part, React.lazy)
    expect(await screen.findByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Gamebase / Home')
    // Un seul appel : la sidebar, la page et le footer lisent la même liste (GamesProvider)
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/games'])
  })

  it("affiche un message si l'API ne répond pas", async () => {
    renderHome(jsonResponse({ detail: 'Server error' }, 500))

    expect(await screen.findByText('Could not load this page. Please try again later.')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Games' })).not.toBeInTheDocument()
  })
})
