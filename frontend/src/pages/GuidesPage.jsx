import { useOutletContext } from 'react-router'
import ComingSoon from '../components/ComingSoon.jsx'
import PageHero from '../components/PageHero.jsx'
import TopBar from '../components/TopBar.jsx'

// Page Guides d'un jeu (/silver-palace/guides). Pas de maquette : elle reprend l'en-tête
// des pages de liste et le cadre ComingSoon des onglets de la fiche personnage.
// Le jeu est déjà chargé par GameLayout, qui le donne avec <Outlet context={game} />.
function GuidesPage() {
  const game = useOutletContext()

  return (
    <>
      <title>{`Guides – ${game.name} – Gamebase`}</title>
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
