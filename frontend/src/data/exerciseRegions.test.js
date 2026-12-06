import { describe, expect, it } from 'vitest'
import { EXERCISES } from './exercises'
import { FRONT_REGIONS, BACK_REGIONS } from './anatomyRegions'
import { exerciseParts, partOf } from './exerciseRegions'

const MAP_PARTS = new Set([...FRONT_REGIONS, ...BACK_REGIONS].map((r) => partOf(r.id)))
const parts = (area, region = 'General') => [...exerciseParts({ area }, region)].sort()

describe('exerciseParts', () => {
  it('lights at least one real body map region for every exercise', () => {
    for (const [region, phases] of Object.entries(EXERCISES)) {
      for (const list of Object.values(phases)) {
        for (const ex of list) {
          const p = exerciseParts(ex, region)
          expect(p.size, `${region}: ${ex.name}`).toBeGreaterThan(0)
          for (const id of p) expect(MAP_PARTS.has(id), `${ex.name}: ${id}`).toBe(true)
        }
      }
    }
  })

  it('maps named body parts', () => {
    expect(parts('Finger pulleys and tendons')).toEqual(['hand'])
    expect(parts('Triceps tendon')).toEqual(['elbow-back', 'triceps'])
    expect(parts('Soleus (deep calf)')).toEqual(['calf-achilles'])
  })

  it('does not read words inside other words', () => {
    expect(parts('Climbing-specific calf reload')).toEqual(['calf-achilles'])
    expect(parts('Quadratus lumborum, obliques')).toEqual(['core', 'lower-back'])
    expect(parts('Cervical spine')).toEqual(['neck', 'neck-upper-trap'])
  })

  it('falls back to the injury area when the text names no body part', () => {
    expect(parts('Sport-specific reload', 'Lats')).toEqual(['lats'])
  })
})
