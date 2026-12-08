import EntryCard from './EntryCard.jsx'
import './RelatedEntries.css'

// Fiches proches, déjà triées par l'API. variant : "rarity" (une ligne par rareté), "contain" ou "icon"
// (grilles simples, sans rareté affichée).
function RelatedEntries({ entries, linkTo, variant = 'rarity' }) {
  if (variant !== 'rarity') {
    return (
      <div className={`related-grid related-grid--${variant}`}>
        {entries.map((entry) => (
          <EntryCard
            key={entry.slug}
            to={linkTo(entry)}
            name={entry.shortName ?? entry.name}
            image={entry.image}
            contain={variant === 'contain'}
            icon={variant === 'icon'}
          />
        ))}
      </div>
    )
  }

  // Liste déjà triée : un nouveau groupe à chaque changement de rareté
  const groups = []
  for (const entry of entries) {
    const last = groups.at(-1)
    if (last && last.rarity === entry.rarity) {
      last.entries.push(entry)
    } else {
      groups.push({ rarity: entry.rarity, entries: [entry] })
    }
  }

  return (
    <div className="panel related">
      {groups.map((group) => (
        <div key={group.rarity ?? 'none'} className={`related__row related__row--rarity-${group.rarity}`}>
          <span className="related__stars">{group.rarity ? `${group.rarity}★` : ''}</span>
          <div className="related__grid">
            {group.entries.map((entry) => (
              <EntryCard
                key={entry.slug}
                to={linkTo(entry)}
                name={entry.shortName ?? entry.name}
                image={entry.image}
                rarity={entry.rarity}
                compact
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default RelatedEntries
