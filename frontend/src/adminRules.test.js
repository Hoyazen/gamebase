import { describe, expect, it } from 'vitest'
import {
  dataErrorText, defaultImagePath, EMPTY_ENTRY_VALUES, entryFormErrors, entryRequestBody, entryToValues, parseData,
} from './adminRules.js'

// Un formulaire valide de nouvelle fiche, modifié par chaque test
const VALID = { ...EMPTY_ENTRY_VALUES, slug: 'new-blade', name: 'The New Blade' }

describe('adminRules', () => {
  it('accepte un formulaire valide (champs facultatifs vides, data = {})', () => {
    expect(entryFormErrors(VALID, true)).toEqual({})
  })

  it('vérifie le slug à la création, avec les règles du back', () => {
    expect(entryFormErrors({ ...VALID, slug: '' }, true).slug).toBe('must not be blank')
    // Le tiret bas est refusé : il sépare le slug de la variante dans le nom des images
    expect(entryFormErrors({ ...VALID, slug: 'new_blade' }, true).slug).toMatch(/lowercase letters/)
    expect(entryFormErrors({ ...VALID, slug: 'New-Blade' }, true).slug).toMatch(/lowercase letters/)
    expect(entryFormErrors({ ...VALID, slug: 'a--b' }, true).slug).toMatch(/lowercase letters/)
    expect(entryFormErrors({ ...VALID, slug: 'a'.repeat(101) }, true).slug).toMatch(/at most 100/)
  })

  it('ne vérifie pas le slug en modification (il ne change plus)', () => {
    expect(entryFormErrors({ ...VALID, slug: '' }, false)).toEqual({})
  })

  it('refuse un nom vide, une rareté qui n\'est pas un entier positif et une image hors du site', () => {
    const errors = entryFormErrors({ ...VALID, name: '   ', rarity: '0', image: 'https://evil.example/x.webp' }, true)
    expect(errors.name).toBe('must not be blank')
    expect(errors.rarity).toMatch(/whole number/)
    expect(errors.image).toMatch(/\/images\//)
    expect(entryFormErrors({ ...VALID, rarity: '4.5' }, true).rarity).toMatch(/whole number/)
    expect(entryFormErrors({ ...VALID, image: 'javascript:alert(1)' }, true).image).toBeDefined()
    expect(entryFormErrors({ ...VALID, rarity: '5', image: '/images/silver-palace/weapons/new-blade.webp' }, true))
      .toEqual({})
  })

  it('refuse un JSON invalide, une liste ou une valeur seule dans data', () => {
    expect(entryFormErrors({ ...VALID, data: '{ "stats": ' }, true).data).toMatch(/^must be valid JSON/)
    expect(parseData('[1, 2]').error).toMatch(/JSON object/)
    expect(parseData('null').error).toMatch(/JSON object/)
    expect(parseData('42').error).toMatch(/JSON object/)
    expect(parseData('{ "level": 70 }')).toEqual({ data: { level: 70 } })
  })

  it('écrit le corps de la création : slug, champs vides à null, rareté en nombre', () => {
    const values = { ...VALID, rarity: '5', shortName: '  ', data: '{ "level": 70 }' }
    expect(entryRequestBody(values, { isNew: true })).toEqual({
      slug: 'new-blade', name: 'The New Blade', shortName: null, rarity: 5, image: null, releaseDate: null,
      data: { level: 70 },
    })
  })

  it('écrit le corps de la modification : la version, sans le slug', () => {
    const body = entryRequestBody({ ...VALID, releaseDate: '2026-11-01' }, { isNew: false, version: 3 })
    expect(body.version).toBe(3)
    expect(body.releaseDate).toBe('2026-11-01')
    expect(body).not.toHaveProperty('slug')
  })

  it('remplit le formulaire à partir d\'une fiche de l\'API (null devient "", data en JSON indenté)', () => {
    const values = entryToValues({
      slug: 'alkali', name: 'Alkali', shortName: null, rarity: null, image: null, releaseDate: null,
      data: { summary: { en: 'Found in mines.' } },
    })
    expect(values).toEqual({
      slug: 'alkali', name: 'Alkali', shortName: '', rarity: '', image: '', releaseDate: '',
      data: '{\n  "summary": {\n    "en": "Found in mines."\n  }\n}',
    })
  })

  it('écrit le chemin d\'image de la convention', () => {
    expect(defaultImagePath('silver-palace', 'weapons', 'bloodbath')).toBe('/images/silver-palace/weapons/bloodbath.webp')
  })

  it('garde le chemin d\'une erreur de data, et nomme data sinon', () => {
    expect(dataErrorText('levelStats[1].values: keys must contain only letters'))
      .toBe('levelStats[1].values: keys must contain only letters.')
    expect(dataErrorText('must be a JSON object, between { and }')).toBe('Data must be a JSON object, between { and }.')
  })
})
