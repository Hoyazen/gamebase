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

// Écrit une date de l'API ("2026-11-25T00:00:00Z") en anglais : "Nov 25, 2026".
// timeZone 'UTC' : la date est lue telle que le back l'a écrite. Sans cette option, un visiteur
// en Amérique (en retard sur UTC) verrait "Nov 24", la veille.
export function formatDate(isoText) {
  return new Date(isoText).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
  })
}

// Écrit une date avec l'heure ("2026-11-28T10:05:00Z") : "Nov 28, 2026, 10:05 UTC".
// Pour le journal de l'admin, où plusieurs changements arrivent le même jour.
// En UTC, comme formatDate, et écrit à la fin pour qu'on ne la prenne pas pour l'heure locale.
// hourCycle 'h23' : heure sur 24 heures (10:05, 18:30), sans AM/PM.
export function formatDateTime(isoText) {
  const text = new Date(isoText).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    hourCycle: 'h23', timeZone: 'UTC',
  })
  return `${text} UTC`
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
