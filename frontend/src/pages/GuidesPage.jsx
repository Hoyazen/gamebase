import { useOutletContext } from 'react-router'
import ComingSoon from '../components/ComingSoon.jsx'
import PageHero from '../components/PageHero.jsx'
import TopBar from '../components/TopBar.jsx'

// Page Guides (pas de maquette) : « coming soon » pour l'instant.
function GuidesPage() {
  const game = useOutletContext()

  return (
    <>
      <title>{`Guides - ${game.name} - Gamebase`}</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: game.name, to: `/${game.slug}` }, { label: 'Guides' }]} />
      <PageHero eyebrow={game.name} title="Guides" banner={game.banner} />

      <div className="page-content page-content--compact">
        <ComingSoon title="Guides coming soon">
          Beginner tips, team building and in-depth builds for {game.name} are on the way.
        </ComingSoon>
      </div>
    </>
  )
}

export default GuidesPage
