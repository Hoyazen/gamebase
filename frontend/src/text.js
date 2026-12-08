// Petites fonctions de texte de l'interface (en anglais).

// "a weapon", "an artefact" (règle simple sur la première lettre)
export function withArticle(word) {
  return /^[aeiou]/i.test(word) ? `an ${word}` : `a ${word}`
}

export function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1)
}

// "Nov 25, 2026". En UTC, sinon un visiteur en Amérique verrait la veille.
export function formatDate(isoText) {
  return new Date(isoText).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
  })
}

// "Nov 28, 2026, 10:05 UTC" (journal admin), sur 24 h
export function formatDateTime(isoText) {
  const text = new Date(isoText).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    hourCycle: 'h23', timeZone: 'UTC',
  })
  return `${text} UTC`
}

// "5.53%" ou "2,646", comme la maquette
export function formatStat(value, percent) {
  if (percent) {
    return `${Math.round(value * 100) / 100}%`
  }
  return Math.round(value).toLocaleString('en-US')
}
