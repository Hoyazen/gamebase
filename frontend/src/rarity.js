// Filtre de rareté, partagé par les pages de liste (« Rarity ») et la tier list (« Highlight »).

// Valeur du filtre quand aucune rareté n'est choisie
export const ALL_RARITIES = 'all'

// Les boutons du filtre : « All », puis une option par rareté présente dans les fiches,
// de la plus haute à la plus basse (5★, 4★, 3★). Les fiches sans rareté sont ignorées.
// Renvoie null s'il y a moins de deux raretés différentes : le filtre ne servirait à rien (comme la maquette).
export function rarityOptions(entries) {
  // new Set retire les doublons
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

// Vrai si la fiche correspond à la rareté choisie (toujours vrai pour « All »)
export function matchesRarity(entry, rarity) {
  return rarity === ALL_RARITIES || String(entry.rarity) === rarity
}
