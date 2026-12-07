import { describe, it, expect } from 'vitest'
import { REFERENCES, getReference, sourceLine, _withReferences } from '../clipReferences'

describe('clipReferences', () => {
  it('holds exactly R1 to R4, all verified', () => {
    expect(REFERENCES.map((r) => r.id)).toEqual(['R1', 'R2', 'R3', 'R4'])
    expect(REFERENCES.every((r) => r.verified === true)).toBe(true)
  })

  it('R1 to R3 carry their numbers', () => {
    expect(getReference('R1').value).toEqual({ elbow: 130, shoulder: 120 })
    expect(getReference('R2').value).toBe(1000)
    expect(getReference('R2').unit).toBe('ms')
    expect(getReference('R3').value).toBe(true)
  })

  it('R4 is a direction with no value', () => {
    expect(getReference('R4').kind).toBe('direction')
    expect(getReference('R4').value).toBeUndefined()
  })

  it('returns null for unknown ids', () => {
    expect(getReference('R9')).toBeNull()
  })

  it('returns null for an unverified entry', () => {
    const copy = REFERENCES.map((r) => (r.id === 'R1' ? { ...r, verified: false } : r))
    _withReferences(copy, () => {
      expect(getReference('R1')).toBeNull()
      expect(getReference('R2')).not.toBeNull()
    })
    expect(getReference('R1')).not.toBeNull()
  })

  it('source lines use the exact copy', () => {
    const coach = 'Coach-set threshold, validated on 4 experienced climbers (Beltrán et al. 2023)'
    expect(sourceLine(getReference('R1'))).toBe(coach)
    expect(sourceLine(getReference('R2'))).toBe(coach)
    expect(sourceLine(getReference('R3'))).toBe(coach)
    expect(sourceLine(getReference('R4'))).toBe(
      '9 experienced climbers vs 9 beginners on a vertical wall (Asakawa & Sakamoto 2019)',
    )
  })

  it('has no em dashes and has source urls', () => {
    for (const r of REFERENCES) {
      expect(JSON.stringify(r)).not.toContain('—')
      expect(r.source.url).toMatch(/^https:\/\/pmc\.ncbi\.nlm\.nih\.gov\//)
    }
  })
})
