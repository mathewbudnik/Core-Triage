import { describe, it, expect, vi } from 'vitest'
import { runRules } from '../poseRuleEngine'

const SPACING = 33
const lm = () => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }))

function makeCache(durationMs = 3000) {
  const cache = new Map()
  for (let t = 0; t <= durationMs; t += SPACING) cache.set(t, lm())
  return cache
}

function makeRule(over = {}) {
  return {
    id: 'stub',
    name: 'Stub',
    cue: 'cue',
    severity: 'important',
    bodyRegion: 'hips-core',
    minDurationMs: 500,
    detect: ({ timestamp }) => ({ matched: timestamp >= 1000 && timestamp <= 2500, confidence: 0.8 }),
    ...over,
  }
}

describe('runRules characterisation', () => {
  it('emits one finding for a matching run', () => {
    const findings = runRules(makeCache(), [makeRule()], {})
    expect(findings).toHaveLength(1)
    expect(findings[0].instanceCount).toBe(1)
  })

  it('starts the timestamp at the first matched frame after the 500 ms warm-up', () => {
    const rule = makeRule({
      detect: ({ timestamp }) => ({ matched: timestamp >= 100 && timestamp <= 2500, confidence: 0.8 }),
    })
    const [finding] = runRules(makeCache(), [rule], {})
    const first = [...makeCache().keys()].find((t) => t >= 500)
    expect(finding.timestamps[0]).toBe(first)
  })

  it('bumps a flag near a fall from important to critical', () => {
    const [plain] = runRules(makeCache(), [makeRule()], {})
    expect(plain.severity).toBe('important')
    expect(plain.isFallProximal).toBe(false)
    const [bumped] = runRules(makeCache(), [makeRule()], { outcome: 'fell', fallTimeMs: 2000 })
    expect(bumped.severity).toBe('critical')
    expect(bumped.isFallProximal).toBe(true)
  })

  it('drops a run shorter than minDurationMs', () => {
    const findings = runRules(makeCache(), [makeRule({ minDurationMs: 2000 })], {})
    expect(findings).toHaveLength(0)
  })

  it('never bumps a win', () => {
    const [finding] = runRules(makeCache(), [makeRule({ kind: 'win' })], { outcome: 'fell', fallTimeMs: 2000 })
    expect(finding.severity).toBe('important')
    expect(finding.isFallProximal).toBe(false)
  })
})

describe('runRules instance detail', () => {
  const detailRule = (over = {}) => makeRule({
    detect: ({ timestamp }) => ({
      matched: timestamp >= 1000 && timestamp <= 2500,
      confidence: 0.8,
      leftBent: 110,
    }),
    describe: (d) => `held ${Math.round(d.durationMs / 100) / 10} s`,
    ...over,
  })

  it('averages numeric detect fields per instance', () => {
    const [finding] = runRules(makeCache(), [detailRule()], {})
    const [inst] = finding.instanceDetails
    expect(inst.avg.leftBent).toBe(110)
    expect(inst.avg).not.toHaveProperty('matched')
    expect(inst.avg).not.toHaveProperty('confidence')
    expect(inst.durationMs).toBe(inst.endMs - inst.startMs)
    expect(inst.startMs).toBe(finding.timestamps[0])
  })

  it('averages varying values and ignores string fields', () => {
    const rule = detailRule({
      detect: ({ timestamp }) => ({
        matched: timestamp >= 1000 && timestamp <= 2500,
        confidence: 0.8,
        leftBent: (timestamp / SPACING) % 2 === 0 ? 100 : 120,
        side: 'left',
      }),
    })
    const [finding] = runRules(makeCache(), [rule], {})
    const { avg } = finding.instanceDetails[0]
    expect(Math.abs(avg.leftBent - 110)).toBeLessThan(1)
    expect(avg).not.toHaveProperty('side')
  })

  it('keeps separate averages for two runs, one closed by a gap and one by a non-match', () => {
    const cache = new Map()
    for (let t = 0; t <= 3000; t += SPACING) {
      if (t > 1500 && t < 2000) continue // missing frames: a gap > maxGapMs
      cache.set(t, lm())
    }
    const rule = detailRule({
      minDurationMs: 300,
      detect: ({ timestamp }) => {
        if (timestamp >= 1000 && timestamp <= 1500) return { matched: true, confidence: 0.8, leftBent: 100 }
        if (timestamp >= 2000 && timestamp <= 2500) return { matched: true, confidence: 0.8, leftBent: 140 }
        return { matched: false }
      },
    })
    const [finding] = runRules(cache, [rule], {})
    expect(finding.instanceCount).toBe(2)
    expect(finding.instanceDetails[0].avg.leftBent).toBe(100)
    expect(finding.instanceDetails[1].avg.leftBent).toBe(140)
    expect(finding.detailLines).toHaveLength(finding.instanceCount)
  })

  it('yields an empty line when describe throws', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const rule = detailRule({ describe: () => { throw new Error('boom') } })
    const [finding] = runRules(makeCache(), [rule], {})
    expect(finding.detailLines).toEqual([''])
    warn.mockRestore()
  })

  it('builds detailLines from describe', () => {
    const [finding] = runRules(makeCache(), [detailRule()], {})
    expect(finding.detailLines).toEqual(['held 1.5 s'])
  })

  it('gives empty detailLines when the rule has no describe', () => {
    const [finding] = runRules(makeCache(), [detailRule({ describe: undefined })], {})
    expect(finding.detailLines).toEqual([])
    expect(finding.instanceDetails).toHaveLength(1)
  })
})
