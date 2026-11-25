// Petites fonctions de texte pour les phrases de l'interface (en anglais).

// Ajoute l'article "a" ou "an" devant un mot : "a weapon", "an artefact", "an epiphany".
// Règle simple sur la première lettre (voyelle -> "an"), suffisante pour les noms des catégories.
export function withArticle(word) {
  return /^[aeiou]/i.test(word) ? `an ${word}` : `a ${word}`
}

// Met la première lettre en majuscule : "weapon" -> "Weapon" (ligne "Type" des fiches).
export function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1)
}

// Écrit une stat comme dans la maquette : 2 décimales au plus pour un pourcentage ("5.53%"),
// un entier avec séparateur de milliers sinon ("2,646").
// Math.round(value * 100) / 100 arrondit à 2 décimales : 5.528 -> 552.8 -> 553 -> 5.53
export function formatStat(value, percent) {
  if (percent) {
    return `${Math.round(value * 100) / 100}%`
  }
  return Math.round(value).toLocaleString('en-US')
}
