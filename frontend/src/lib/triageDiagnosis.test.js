import { describe, expect, it } from 'vitest'
import { buildDifferentials, buildHero } from './triageDiagnosis'
import { MECHANISMS, mechanismsFor } from '../data/triageOptions'

describe('buildHero', () => {
  it('gives a severe result no actions and a red-flag body', () => {
    const hero = buildHero({
      severity: { level: 'severe', label: 'Severe', action: 'See a doctor.' },
      buckets: [{ title: 'Possible fracture', why: 'Sudden loud pop.' }],
      red_flags: ['Cannot bear weight'],
      plan: { 'Immediate next 7-10 days': ['Ice the area'] },
    })
    expect(hero.actions).toEqual([])
    expect(hero.redFlagBody).toBeTruthy()
  })
})

describe('buildDifferentials', () => {
  it('returns at most 3 items taken from buckets 1..3', () => {
    const buckets = ['a', 'b', 'c', 'd', 'e'].map((t) => ({ title: t, why: `why ${t}` }))
    const diffs = buildDifferentials({ buckets })
    expect(diffs).toHaveLength(3)
    expect(diffs.map((d) => d.title)).toEqual(['b', 'c', 'd'])
  })
})

describe('mechanismsFor', () => {
  it('picks the list for the zone', () => {
    expect(mechanismsFor('Knee')).toBe(MECHANISMS.lower)
    expect(mechanismsFor('Finger')).toBe(MECHANISMS.finger)
    expect(mechanismsFor('Elbow')).toBe(MECHANISMS.upper)
  })
})
