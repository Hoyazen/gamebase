import { useOutletContext, useParams } from 'react-router'
import { entryPath } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import EntryErrorBoundary from '../components/EntryErrorBoundary.jsx'
import TopBar from '../components/TopBar.jsx'
import ArtefactDetail from './ArtefactDetail.jsx'
import CharacterDetail from './CharacterDetail.jsx'
import EpiphanyDetail from './EpiphanyDetail.jsx'
import NotFoundPage from './NotFoundPage.jsx'
import WeaponDetail from './WeaponDetail.jsx'

// Un modèle par catégorie : le contenu MongoDB change selon le type
const TEMPLATES = {
  characters: CharacterDetail,
  weapons: WeaponDetail,
  epiphanies: EpiphanyDetail,
  artefacts: ArtefactDetail,
}

// Page d'une fiche : charge la fiche puis la confie au modèle de sa catégorie.
function EntryPage() {
  const game = useOutletContext()
  const { category: categorySlug, slug } = useParams()
  const category = game.categories.find((item) => item.slug === categorySlug)
  const Template = TEMPLATES[categorySlug]

  // 404 sans appeler l'API
  if (!category || !Template) {
    return <NotFoundPage />
  }

  // key : changer de fiche remet le slider à zéro
  return <EntryContent key={slug} game={game} category={category} slug={slug} Template={Template} />
}

function EntryContent({ game, category, slug, Template }) {
  const { data: entry, error, loading } = useApiData(entryPath(game.slug, category.slug, slug))

  if (error?.status === 404) {
    return <NotFoundPage />
  }

  return (
    <>
      {entry && <title>{`${entry.name} - ${game.name} - Gamebase`}</title>}
      <TopBar crumbs={[
        { label: 'Gamebase', to: '/' },
        { label: game.name, to: `/${game.slug}` },
        { label: category.name, to: `/${game.slug}/${category.slug}` },
        ...(entry ? [{ label: entry.name }] : []),
      ]} />
      {/* place réservée : la page ne saute pas */}
      {loading && <p className="status-message loading-space">Loading…</p>}
      {error && <p className="status-message">Could not load this page. Please try again later.</p>}
      {/* data d'une forme inattendue : un message au lieu d'une page blanche.
          Recréé à chaque fiche (key), l'erreur ne se garde pas. */}
      {entry && (
        <EntryErrorBoundary backTo={`/${game.slug}/${category.slug}`}
          backLabel={`All ${category.name.toLowerCase()}`} title={entry.name}>
          <Template game={game} category={category} entry={entry} />
        </EntryErrorBoundary>
      )}
    </>
  )
}

export default EntryPage
