// Filtre de rareté, pour les listes et la tier list.

export const ALL_RARITIES = 'all'

// « All » puis chaque rareté présente, de la plus haute à la plus basse.
// null s'il y a moins de deux raretés : le filtre ne servirait à rien.
export function rarityOptions(entries) {
  const rarities = [...new Set(entries.map((entry) => entry.rarity).filter((value) => value != null))]
    .sort((a, b) => b - a)
  if (rarities.length < 2) {
    return null
  }
  return [
    { value: ALL_RARITIES, label: 'All' },
    ...rarities.map((value) => ({ value: String(value), label: `${value}★` })),
  ]
}

export function matchesRarity(entry, rarity) {
  return rarity === ALL_RARITIES || String(entry.rarity) === rarity
}
