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

// Modèle d'affichage de chaque catégorie : une fiche d'arme n'a pas la même forme qu'une fiche
// de personnage (le contenu MongoDB change selon le type).
const TEMPLATES = {
  characters: CharacterDetail,
  weapons: WeaponDetail,
  epiphanies: EpiphanyDetail,
  artefacts: ArtefactDetail,
}

// Page d'une fiche (/silver-palace/weapons/bloodbath). Une seule page pour toutes les fiches :
// elle charge la fiche, puis la confie au modèle de sa catégorie.
function EntryPage() {
  const game = useOutletContext()
  const { category: categorySlug, slug } = useParams()
  const category = game.categories.find((item) => item.slug === categorySlug)
  const Template = TEMPLATES[categorySlug]

  // Catégorie inconnue, ou dont la page de fiche n'existe pas encore : 404 sans appeler l'API
  if (!category || !Template) {
    return <NotFoundPage />
  }

  // key : passer d'une fiche à une autre recrée le contenu, ce qui remet le slider à zéro
  return <EntryContent key={slug} game={game} category={category} slug={slug} Template={Template} />
}

function EntryContent({ game, category, slug, Template }) {
  const { data: entry, error, loading } = useApiData(entryPath(game.slug, category.slug, slug))

  // Fiche inconnue (l'API répond 404) : page 404 dans la mise en page du jeu
  if (error?.status === 404) {
    return <NotFoundPage />
  }

  return (
    <>
      {entry && <title>{`${entry.name} – ${game.name} – Gamebase`}</title>}
      <TopBar crumbs={[
        { label: 'Gamebase', to: '/' },
        { label: game.name, to: `/${game.slug}` },
        { label: category.name, to: `/${game.slug}/${category.slug}` },
        // Le nom de la fiche s'affiche dès qu'elle est chargée
        ...(entry ? [{ label: entry.name }] : []),
      ]} />
      {/* loading-space : la place est réservée pendant le chargement, la page ne saute pas (global.css) */}
      {loading && <p className="status-message loading-space">Loading…</p>}
      {error && <p className="status-message">Could not load this page. Please try again later.</p>}
      {/* EntryErrorBoundary : si le modèle plante (data d'une forme inattendue), la fiche affiche
          son nom et un message au lieu d'une page blanche. EntryContent est recréé à chaque fiche (key),
          donc l'erreur d'une fiche n'est pas gardée pour la suivante. */}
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
