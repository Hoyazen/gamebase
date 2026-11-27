import { describe, expect, it } from 'vitest'
import {
  changePasswordErrors, deleteAccountErrors, loginErrors, passwordError, signupErrors, toSentence,
} from './authRules.js'

// Les règles du front doivent dire la même chose que celles du back (PasswordValidatorTest côté Java)
describe('passwordError', () => {
  it('demande au moins 12 caractères', () => {
    expect(passwordError('abcdefghijk')).toBe('must be at least 12 characters')
    expect(passwordError('abcdefghijkl')).toBeNull()
  })

  it('compte un emoji pour un seul caractère', () => {
    // 11 emojis : 22 unités pour String.length, mais 11 caractères -> refusé
    expect('🎮'.repeat(11).length).toBe(22)
    expect(passwordError('🎮'.repeat(11))).toBe('must be at least 12 characters')
    expect(passwordError('🎮'.repeat(12))).toBeNull()
  })

  it('refuse au-delà de 72 octets UTF-8, pas 72 caractères', () => {
    expect(passwordError('a'.repeat(72))).toBeNull()
    expect(passwordError('a'.repeat(73))).toMatch(/72 bytes/)
    // 36 "é" = 72 octets : accepté ; 37 "é" = 74 octets : refusé
    expect(passwordError('é'.repeat(36))).toBeNull()
    expect(passwordError('é'.repeat(37))).toMatch(/72 bytes/)
    // 18 emojis = 72 octets ; 19 = 76 octets
    expect(passwordError('🎮'.repeat(18))).toBeNull()
    expect(passwordError('🎮'.repeat(19))).toMatch(/72 bytes/)
  })
})

describe('signupErrors', () => {
  const valid = {
    username: 'Ashley_2', email: 'ashley@example.com', password: 'correct horse battery',
    confirmPassword: 'correct horse battery', acceptTerms: true,
  }

  it("n'a aucune erreur pour un formulaire valide", () => {
    expect(signupErrors(valid)).toEqual({})
  })

  it('refuse un pseudo avec un espace ou trop court', () => {
    expect(signupErrors({ ...valid, username: 'a b' })).toHaveProperty('username')
    expect(signupErrors({ ...valid, username: 'ab' })).toHaveProperty('username')
  })

  it('demande la même confirmation et les conditions acceptées', () => {
    expect(signupErrors({ ...valid, confirmPassword: 'other' })).toEqual({ confirmPassword: 'passwords do not match' })
    expect(signupErrors({ ...valid, acceptTerms: false })).toHaveProperty('acceptTerms')
  })
})

describe('loginErrors', () => {
  it("ne vérifie que les champs vides : pas de règle de longueur à la connexion", () => {
    expect(loginErrors({ email: 'a@b.c', password: 'short' })).toEqual({})
    expect(loginErrors({ email: '  ', password: '' })).toEqual({ email: 'must not be blank', password: 'must not be blank' })
  })
})

describe('changePasswordErrors', () => {
  const valid = {
    currentPassword: 'old password', newPassword: 'a brand new passphrase', confirmPassword: 'a brand new passphrase',
  }

  it("n'a aucune erreur pour un formulaire valide", () => {
    expect(changePasswordErrors(valid)).toEqual({})
  })

  it("applique au nouveau mot de passe la règle de l'inscription, pas à l'actuel", () => {
    // Mot de passe actuel court : accepté (il a pu être créé avant la règle des 12 caractères)
    expect(changePasswordErrors({ ...valid, currentPassword: 'short' })).toEqual({})
    expect(changePasswordErrors({ ...valid, currentPassword: '' })).toEqual({ currentPassword: 'must not be blank' })
    expect(changePasswordErrors({ ...valid, newPassword: 'short', confirmPassword: 'short' }))
      .toEqual({ newPassword: 'must be at least 12 characters' })
  })

  it('demande la même confirmation', () => {
    expect(changePasswordErrors({ ...valid, confirmPassword: 'other' })).toEqual({ confirmPassword: 'passwords do not match' })
  })
})

describe('deleteAccountErrors', () => {
  it('demande le mot de passe', () => {
    expect(deleteAccountErrors({ password: '' })).toEqual({ password: 'must not be blank' })
    expect(deleteAccountErrors({ password: 'anything' })).toEqual({})
  })
})

describe('toSentence', () => {
  it('met une majuscule et un point', () => {
    expect(toSentence('must not be blank')).toBe('Must not be blank.')
    expect(toSentence('This username is already taken.')).toBe('This username is already taken.')
  })
})
