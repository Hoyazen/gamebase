import { entriesPath } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import DetailSection from './DetailSection.jsx'
import RelatedEntries from './RelatedEntries.jsx'

// Section "Related …" : les fiches de la catégorie qui passent match, sauf celle affichée.
// Bloc secondaire : caché pendant le chargement, en cas d'erreur ou s'il est vide.
function RelatedSection({ game, category, entry, match, subtitle, variant }) {
  const { data: entries } = useApiData(entriesPath(game.slug, category.slug))

  const related = (entries ?? []).filter((item) => item.slug !== entry.slug && match(item))

  if (related.length === 0) {
    return null
  }

  return (
    <DetailSection id="related" title={`Related ${category.name.toLowerCase()}`} subtitle={subtitle}>
      <RelatedEntries
        entries={related}
        linkTo={(item) => `/${game.slug}/${category.slug}/${item.slug}`}
        variant={variant}
      />
    </DetailSection>
  )
}

export default RelatedSection
