import { useOutletContext } from 'react-router'
import { LEGAL_UPDATED } from '../legalInfo.js'
import PageHero from './PageHero.jsx'
import SectionHeading from './SectionHeading.jsx'
import TopBar from './TopBar.jsx'
import './LegalPage.css'

// Mise en page commune des pages Terms, Privacy Policy et Legal notice (pas de maquette) :
// l'en-tête des pages de liste (PageHero), puis des sections avec les titres numérotés du site.
// Props : title (le titre de la page), children (les sections, avec LegalSection).
function LegalPage({ title, children }) {
  // La liste des jeux, déjà chargée par SiteLayout : la bannière du premier jeu sert de fond à l'en-tête
  const games = useOutletContext()
  const firstLiveGame = games.find((game) => !game.comingSoon)

  return (
    <>
      <title>{`Gamebase – ${title}`}</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: title }]} />
      <PageHero eyebrow="Gamebase" title={title} intro={`Last updated: ${LEGAL_UPDATED}`}
        banner={firstLiveGame?.banner} />

      <div className="page-content page-content--compact">
        <article className="legal">{children}</article>
      </div>
    </>
  )
}

// Une partie d'une page légale : titre numéroté ("01 Publisher") et texte
export function LegalSection({ number, title, children }) {
  return (
    <section className="legal__section">
      <SectionHeading number={number} title={title} />
      <div className="legal__text">{children}</div>
    </section>
  )
}

export default LegalPage
