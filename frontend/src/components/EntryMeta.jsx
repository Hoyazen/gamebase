import { capitalize, formatDate } from '../text.js'

// « Type  Weapon     Last updated  Nov 28, 2026 » sous le titre d'une fiche.
// Sans updatedAt, « Last updated » est caché (pas de date inventée).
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
