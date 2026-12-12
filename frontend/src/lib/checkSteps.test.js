import { describe, expect, it } from 'vitest'
import { stepsFor, pruneForZone } from './checkSteps'

describe('stepsFor', () => {
  it('has 5 steps for Elbow, 6 for Finger, 5 for null', () => {
    expect(stepsFor('Elbow')).toHaveLength(5)
    expect(stepsFor(null)).toEqual(['area', 'onset', 'mechanism', 'pain', 'anythingElse'])
    expect(stepsFor('Finger')).toEqual(['area', 'onset', 'mechanism', 'fingerDetails', 'pain', 'anythingElse'])
  })
})

describe('pruneForZone', () => {
  const base = {
    region: 'Shoulder', mechanism: 'Hard crimp', onset: 'Sudden', severity: 6,
    which_finger: '', finger_location: '', grip_mode: '', signal_chips: [],
  }
  it('clears a mechanism the new zone does not offer', () => {
    expect(pruneForZone(base, 'Knee')).toMatchObject({ region: 'Knee', mechanism: '' })
  })
  it('keeps a mechanism the new zone offers', () => {
    expect(pruneForZone(base, 'Finger').mechanism).toBe('Hard crimp')
  })
  it('clears finger details when leaving Finger', () => {
    const f = { ...base, region: 'Finger', which_finger: 'Index', finger_location: 'palm_base', grip_mode: 'Crimp' }
    const out = pruneForZone(f, 'Elbow')
    expect([out.which_finger, out.finger_location, out.grip_mode]).toEqual(['', '', ''])
  })
  it('drops signal chips not valid for the new zone', () => {
    const f = { ...base, region: 'Finger', signal_chips: ['pop', 'cant_extend'] }
    expect(pruneForZone(f, 'Knee').signal_chips).toEqual(['pop'])
  })
  it('keeps onset and severity', () => {
    const out = pruneForZone(base, 'Knee')
    expect(out.onset).toBe('Sudden')
    expect(out.severity).toBe(6)
  })
})
