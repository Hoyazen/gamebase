import { entriesPath } from '../api/games.js'
import { useApiData } from '../api/useApiData.js'
import DetailSection from './DetailSection.jsx'
import RelatedEntries from './RelatedEntries.jsx'

// Section "Related ..." d'une fiche : les autres fiches de la même catégorie qui lui ressemblent.
// Elle charge la liste de la catégorie (une requête), puis garde les fiches choisies par "match".
// Props :
//   game, category : le jeu et la catégorie de la fiche affichée
//   entry          : la fiche affichée (elle est retirée de la liste)
//   match          : fonction qui dit si une fiche de la liste est proche,
//                    par exemple (item) => item.attributes?.identity === 'saviour'
//   subtitle       : le sous-titre ("Other Saviour weapons")
//   variant        : la forme du bloc, transmise à RelatedEntries ("rarity", "contain" ou "icon")
// La section est cachée tant que la liste n'est pas arrivée, en cas d'erreur, et s'il n'y a aucune
// fiche proche : c'est un bloc secondaire, il ne doit pas gêner le reste de la fiche.
function RelatedSection({ game, category, entry, match, subtitle, variant }) {
  const { data: entries } = useApiData(entriesPath(game.slug, category.slug))

  // L'ordre de l'API (rareté décroissante, puis nom) est gardé par filter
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
