import { useOutletContext } from 'react-router'
import { LEGAL_UPDATED } from '../legalInfo.js'
import PageHero from './PageHero.jsx'
import SectionHeading from './SectionHeading.jsx'
import TopBar from './TopBar.jsx'
import './LegalPage.css'

// Mise en page commune des pages légales (pas de maquette).
function LegalPage({ title, children }) {
  // la bannière du premier jeu sert de fond
  const games = useOutletContext()
  const firstLiveGame = games.find((game) => !game.comingSoon)

  return (
    <>
      <title>{`Gamebase - ${title}`}</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: title }]} />
      <PageHero eyebrow="Gamebase" title={title} intro={`Last updated: ${LEGAL_UPDATED}`}
        banner={firstLiveGame?.banner} />

      <div className="page-content page-content--compact">
        <article className="legal">{children}</article>
      </div>
    </>
  )
}

export function LegalSection({ number, title, children }) {
  return (
    <section className="legal__section">
      <SectionHeading number={number} title={title} />
      <div className="legal__text">{children}</div>
    </section>
  )
}

export default LegalPage
