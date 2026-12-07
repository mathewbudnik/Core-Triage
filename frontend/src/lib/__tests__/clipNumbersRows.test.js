import { describe, it, expect } from 'vitest'
import { buildNumberRows, trackingNote, buildFallMove } from '../clipNumbersRows'

const NOTE = "Couldn't follow your hands well enough on this clip to break it into moves. Filming closer and from the side helps."

const staticM = {
  armOpen: { checkedMs: 4000, openShare: 0.62, longestBelow: { startMs: 3000, endMs: 4000 }, phases: ['feet'] },
  stillness: { stillShare: 0.3, stillMs: 3000, longPauses: [{ startMs: 1000, endMs: 3000 }, { startMs: 5000, endMs: 7000 }] },
  feet: { placements: 6, adjustmentsPerPlacement: 1.25, worst: { ts: 2200, adjustments: 3 }, trackedFeet: 2 },
  hipsOverFeet: { checkedMs: 2000, insideShare: 0.4 },
}
const moveM = {
  feetSetBeforeReach: {
    reaches: 4, feetSet: 3,
    reachList: [
      { leaveMs: 1000, feetSet: true }, { leaveMs: 2000, feetSet: false },
      { leaveMs: 3000, feetSet: true }, { leaveMs: 4000, feetSet: true },
    ],
  },
  supportingHand: {
    reaches: 4, overOneSecond: 1,
    supportMovingMs: [0, 0, 1500, 200],
    reachDurationsMs: [800, 1000, 1200, 1000],
  },
  fallMove: null,
}
const ok = { ok: true, reason: null }
const ctx = (over = {}) => ({ wallAngle: 'vertical', focus: [], ...over })
const nullMoves = { feetSetBeforeReach: null, supportingHand: null, fallMove: null }
const run = (over = {}) => buildNumberRows({
  staticM, moveM, tracking: ok, context: ctx(), history: [], key: 'k', ...over,
})
const ids = (rows) => rows.map((r) => r.id)
const hist = (n, over = {}) => Array.from({ length: n }, (_, i) => ({
  key: 'h' + i,
  context: { wallAngle: 'vertical' },
  values: { armOpenShare: 0.5, stillShare: 0.2, adjustmentsPerPlacement: 2, hipsInsideShare: 0.3, ...over },
}))

describe('buildNumberRows', () => {
  it('defaults to M1 to M6', () => {
    expect(ids(run())).toEqual(['M1', 'M2', 'M3', 'M4', 'M5', 'M6'])
  })

  it('puts M1 first for an arms focus', () => {
    expect(ids(run({ context: ctx({ focus: ['arms'] }) }))[0]).toBe('M1')
  })

  it('puts M3 then M5 first for a feet focus', () => {
    expect(ids(run({ context: ctx({ focus: ['feet'] }) })).slice(0, 2)).toEqual(['M3', 'M5'])
  })

  it('puts M4 first for a hips focus', () => {
    expect(ids(run({ context: ctx({ focus: ['hips'] }) }))[0]).toBe('M4')
  })

  it('puts M5 and M6 first for sequencing and dynamic', () => {
    expect(ids(run({ context: ctx({ focus: ['sequencing'] }) })).slice(0, 2)).toEqual(['M5', 'M6'])
    expect(ids(run({ context: ctx({ focus: ['dynamic'] }) })).slice(0, 2)).toEqual(['M5', 'M6'])
  })

  it('leaves M4 out on a slab', () => {
    expect(ids(run({ context: ctx({ wallAngle: 'slab' }) }))).not.toContain('M4')
  })

  it('leaves M5 and M6 out when the move measures are null', () => {
    const rows = run({ moveM: nullMoves, tracking: { ok: false, reason: 'rate' } })
    expect(ids(rows)).toEqual(['M1', 'M2', 'M3', 'M4'])
    expect(trackingNote({ ok: false, reason: 'rate' })).toBe(NOTE)
  })

  it('omits rows whose measure is null', () => {
    const rows = run({ staticM: { ...staticM, armOpen: null, hipsOverFeet: null, feet: { ...staticM.feet, adjustmentsPerPlacement: null } } })
    expect(ids(rows)).toEqual(['M2', 'M5', 'M6'])
  })

  it('formats values', () => {
    const byId = Object.fromEntries(run().map((r) => [r.id, r]))
    expect(byId.M1.title).toBe('Arm open while setting feet')
    expect(byId.M1.value).toBe('62% of the time')
    expect(byId.M2.value).toBe('30% of the clip')
    expect(byId.M3.value).toBe('1.3 per placement')
    expect(byId.M4.value).toBe('40% of still time')
    expect(byId.M5.value).toBe('3 of 4 reaches')
    expect(byId.M6.value).toBe('3 of 4 reaches')
  })

  it('adds the coach-set comparisons and sources', () => {
    const byId = Object.fromEntries(run().map((r) => [r.id, r]))
    expect(byId.M1.comparison).toBe('Coach-set target: elbow at least 130° and shoulder at least 120° while your feet move')
    expect(byId.M5.comparison).toBe('Coach-set target: both feet stay put through the reach')
    expect(byId.M6.comparison).toBe('Coach-set target: the supporting hand moves for no more than 1 second')
    expect(byId.M1.source).toMatch(/Beltrán/)
    expect(byId.M5.source).toMatch(/Beltrán/)
    expect(byId.M2.source).toBeNull()
  })

  it('words the M1 target from the phases checked', () => {
    const grip = run({ staticM: { ...staticM, armOpen: { ...staticM.armOpen, phases: ['feet', 'grip'] } } })
    expect(grip.find((r) => r.id === 'M1').comparison).toBe(
      'Coach-set target: elbow at least 130° and shoulder at least 120° while your feet move and while you hold a grip',
    )
  })

  it('notes how much time M1 and M4 were checked over', () => {
    const byId = Object.fromEntries(run().map((r) => [r.id, r]))
    expect(byId.M1.notes).toContainEqual({ text: 'Over 4.0 s of checked time', source: null, muted: true })
    expect(byId.M4.notes).toEqual([{ text: 'Over 2.0 s of checked time', source: null, muted: true }])
  })

  it('carries the full reference behind each source line', () => {
    const byId = Object.fromEntries(run().map((r) => [r.id, r]))
    expect(byId.M1.sourceRef.id).toBe('R1')
    expect(byId.M5.sourceRef.id).toBe('R3')
    expect(byId.M6.sourceRef.id).toBe('R2')
    expect(byId.M2.sourceRef).toBeNull()
  })

  it('shows the R4 direction once under M1 with its own source', () => {
    const m1 = run().find((r) => r.id === 'M1')
    expect(m1.notes).toContainEqual({
      text: 'Experienced climbers keep the supporting arm straighter than beginners do.',
      source: expect.stringMatching(/Asakawa/),
      sourceRef: expect.objectContaining({ id: 'R4' }),
    })
    const all = run().flatMap((r) => r.notes ?? []).filter((n) => /Experienced climbers/.test(n.text))
    expect(all).toHaveLength(1)
  })

  it('adds the median reach time under M6', () => {
    const m6 = run().find((r) => r.id === 'M6')
    // durations 800, 1000, 1000, 1200 -> median 1000 ms
    expect(m6.notes).toContainEqual({ text: 'Your reaches took 1.0 s on average', source: null })
  })

  it('collects timestamps', () => {
    const byId = Object.fromEntries(run().map((r) => [r.id, r]))
    expect(byId.M1.timestamps).toEqual([3000])
    expect(byId.M2.timestamps).toEqual([1000, 5000])
    expect(byId.M3.timestamps).toEqual([2200])
    expect(byId.M4.timestamps).toEqual([])
    expect(byId.M5.timestamps).toEqual([2000])
    expect(byId.M6.timestamps).toEqual([3000])
  })

  it('caps jump timestamps at 3 per row', () => {
    const many = Array.from({ length: 6 }, (_, i) => ({ startMs: i * 1000, endMs: i * 1000 + 2000 }))
    const m2 = run({ staticM: { ...staticM, stillness: { ...staticM.stillness, longPauses: many } } }).find((r) => r.id === 'M2')
    expect(m2.timestamps).toEqual([0, 1000, 2000])
  })

  it('gives no history line with fewer than 3 entries', () => {
    const rows = run({ history: hist(2) })
    const m2 = rows.find((r) => r.id === 'M2')
    expect(m2.comparison).toBeNull()
    expect(JSON.stringify(rows)).not.toMatch(/Your last/)
  })

  it('adds the history line with 3 or more same-wall entries', () => {
    const byId = Object.fromEntries(run({ history: hist(3) }).map((r) => [r.id, r]))
    expect(byId.M2.comparison).toBe('Your last 3 vertical clips: 20%')
    expect(byId.M3.comparison).toBe('Your last 3 vertical clips: 2.0 per placement')
    expect(byId.M4.comparison).toBe('Your last 3 vertical clips: 30%')
    expect(byId.M1.notes[0].text).toBe('Your last 3 vertical clips: 50%')
  })

  it('ignores other wall angles and the clip itself', () => {
    const h = [...hist(2), { ...hist(1)[0], key: 'k' }, { ...hist(1)[0], key: 'o', context: { wallAngle: 'overhang' } }]
    const rows = run({ history: h })
    expect(JSON.stringify(rows)).not.toMatch(/Your last/)
  })

  it('never uses an em dash', () => {
    const rows = run({ history: hist(3), context: ctx({ focus: ['arms'] }) })
    expect(JSON.stringify(rows)).not.toContain('—')
    expect(trackingNote({ ok: false })).not.toContain('—')
  })
})

describe('trackingNote', () => {
  it('is null when tracking is ok or absent', () => {
    expect(trackingNote(ok)).toBeNull()
    expect(trackingNote(null)).toBeNull()
  })
  it('returns the exact copy when not ok', () => {
    expect(trackingNote({ ok: false, reason: 'coverage' })).toBe(NOTE)
  })
})

describe('buildFallMove', () => {
  const fall = {
    leaveMs: 4200, supportMovingMs: 1500, feetSet: false, armOpenShare: 0.5,
    average: { supportMovingMs: 400, feetSetShare: 0.8, armOpenShare: 0.2 },
  }
  it('compares the fall move with the other reaches', () => {
    const r = buildFallMove(fall)
    expect(r.heading).toBe('Your last move before the fall')
    expect(r.leaveMs).toBe(4200)
    expect(r.lines).toEqual([
      'Other hand moved for 1.5 s (your other reaches: 0.4 s)',
      'Feet were moving (your other reaches: set on 80%)',
      'Arm open 50% of the reach (your other reaches: 20%)',
    ])
  })
  it('skips lines with null values and returns null for no fall move', () => {
    const r = buildFallMove({ ...fall, armOpenShare: null, average: { ...fall.average, feetSetShare: null } })
    expect(r.lines).toEqual(['Other hand moved for 1.5 s (your other reaches: 0.4 s)', 'Feet were moving'])
    expect(buildFallMove(null)).toBeNull()
    expect(JSON.stringify(buildFallMove(fall))).not.toContain('—')
  })
})
