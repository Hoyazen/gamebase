import { describe, expect, it } from 'vitest'
import { capitalize, formatDateTime, formatStat, withArticle } from './text.js'

describe('formatDateTime', () => {
  it("écrit la date et l'heure en UTC, sur 24 heures", () => {
    expect(formatDateTime('2026-11-28T18:30:00Z')).toBe('Nov 28, 2026, 18:30 UTC')
    // Minuit reste 00:00 (et pas 24:00), juste après le changement de jour en UTC
    expect(formatDateTime('2026-11-29T00:05:00Z')).toBe('Nov 29, 2026, 00:05 UTC')
  })
})

describe('formatStat', () => {
  it('écrit un pourcentage avec 2 décimales au plus', () => {
    expect(formatStat(5.528, true)).toBe('5.53%')
    expect(formatStat(12, true)).toBe('12%')
    expect(formatStat(3.2, true)).toBe('3.2%')
  })

  it('écrit les autres valeurs en entier avec séparateur de milliers', () => {
    expect(formatStat(2646, false)).toBe('2,646')
    expect(formatStat(34.83, false)).toBe('35')
  })
})

describe('capitalize', () => {
  it('met seulement la première lettre en majuscule', () => {
    expect(capitalize('weapon')).toBe('Weapon')
    expect(capitalize('artefact set')).toBe('Artefact set')
  })
})

describe('withArticle', () => {
  it('met "an" devant une voyelle et "a" devant une consonne', () => {
    expect(withArticle('artefact')).toBe('an artefact')
    expect(withArticle('epiphany')).toBe('an epiphany')
    expect(withArticle('weapon')).toBe('a weapon')
    expect(withArticle('catalyst')).toBe('a catalyst')
    expect(withArticle('character')).toBe('a character')
  })
})
