import { capitalize, formatDate } from '../text.js'

// Les informations en petit de l'en-tête des fiches (prop meta de EntryHero), comme les maquettes :
// « Type  Weapon     Last updated  Nov 28, 2026 ». Avant la 4d, chaque modèle de fiche écrivait
// « Type » lui-même ; les 4 copies sont remplacées par ce composant.
// Props :
//   itemName  : le nom d'une fiche de la catégorie au singulier ("weapon")
//   updatedAt : date de la dernière modification par l'admin (API), ou null si la fiche n'a jamais
//               été modifiée : « Last updated » est alors caché (pas de date inventée)
function EntryMeta({ itemName, updatedAt }) {
  return (
    <>
      <span><span className="entry-hero__meta-label">Type</span> <strong>{capitalize(itemName)}</strong></span>
      {updatedAt && (
        <span>
          <span className="entry-hero__meta-label">Last updated</span>
          {' '}<strong><time dateTime={updatedAt}>{formatDate(updatedAt)}</time></strong>
        </span>
      )}
    </>
  )
}

export default EntryMeta
