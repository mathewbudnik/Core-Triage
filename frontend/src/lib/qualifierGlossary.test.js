import { describe, it, expect } from 'vitest'
import { plainTitle } from './qualifierGlossary'

describe('plainTitle', () => {
  it('replaces an em dash with a sentence break', () => {
    expect(plainTitle('Acute tissue injury — consider evaluation'))
      .toBe('Acute tissue injury. Consider evaluation')
  })
  it('leaves a title with no dash unchanged', () => {
    expect(plainTitle('Pulley strain')).toBe('Pulley strain')
  })
  it('passes non-strings through', () => {
    expect(plainTitle(null)).toBeNull()
    expect(plainTitle(undefined)).toBeUndefined()
  })
})
