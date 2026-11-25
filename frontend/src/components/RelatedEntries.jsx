import EntryCard from './EntryCard.jsx'
import './RelatedEntries.css'

// Bloc "Related" d'une fiche : des fiches proches de celle affichée.
// Props :
//   entries : les fiches à afficher, déjà triées par rareté décroissante (ordre renvoyé par l'API)
//   linkTo  : fonction qui donne le lien d'une fiche, (entry) => "/silver-palace/weapons/bitter-tea"
//   variant : la forme du bloc, selon la maquette de la fiche :
//             "rarity"  (par défaut) une ligne par rareté, "4★" puis ses cartes (arme, Bloodbath)
//             "contain" grille simple de cartes à image entière (epiphany, Bloodline Feud)
//             "icon"    grille simple de petites icônes (artefact, City Grime)
//             Dans les grilles simples, toutes les fiches ont la même rareté (ou aucune) : on ne l'affiche pas.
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

  // Regroupe les fiches par rareté, en gardant l'ordre : [{ rarity: 4, entries: [...] }, { rarity: 3, ... }].
  // La liste est déjà triée, il suffit donc d'ouvrir un groupe à chaque changement de rareté.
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
