import { describe, expect, it } from 'vitest'
import { withArticle } from './text.js'

describe('withArticle', () => {
  it('met "an" devant une voyelle et "a" devant une consonne', () => {
    expect(withArticle('artefact')).toBe('an artefact')
    expect(withArticle('epiphany')).toBe('an epiphany')
    expect(withArticle('weapon')).toBe('a weapon')
    expect(withArticle('catalyst')).toBe('a catalyst')
    expect(withArticle('character')).toBe('a character')
  })
})
