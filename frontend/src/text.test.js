import { describe, expect, it } from 'vitest'
import { capitalize, formatStat, withArticle } from './text.js'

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
