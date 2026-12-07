import { describe, it, expect } from 'vitest'

const modules = import.meta.glob('../poseRules/*.js', { eager: true })
const rules = Object.values(modules)
  .flatMap((mod) => Object.values(mod))
  .filter((r) => r && typeof r === 'object' && typeof r.id === 'string')

const COPY_FIELDS = ['cue', 'whyItMatters', 'howToFix', 'whenYouSeeIt']
const RULE_ID = /^[A-Z]\d{2}$/

function shoutedWords(text) {
  return (text.match(/\b[A-Z]{3,}\b/g) || []).filter((w) => !RULE_ID.test(w))
}

describe('rule copy', () => {
  it('loads all 28 rules', () => {
    expect(rules).toHaveLength(28)
  })

  for (const rule of rules) {
    for (const field of COPY_FIELDS) {
      const text = rule[field]
      if (text == null) continue

      it(`${rule.id}.${field} has no em dash, shouting or degrees`, () => {
        expect(text).not.toContain('—')
        expect(shoutedWords(text)).toEqual([])
        expect(text).not.toContain('°')
      })
    }

    if (typeof rule.describe === 'function') {
      it(`${rule.id}.describe has no degrees`, () => {
        const line = rule.describe({ startMs: 0, endMs: 1500, durationMs: 1500, avg: {} })
        expect(typeof line).toBe('string')
        expect(line).not.toContain('°')
      })
    }
  }

  it('duration rules describe how long the position was held', () => {
    const byId = Object.fromEntries(rules.map((r) => [r.id, r]))
    for (const id of ['S01', 'W04', 'H04', 'S05']) {
      expect(typeof byId[id].describe).toBe('function')
      expect(byId[id].describe({ startMs: 0, endMs: 1600, durationMs: 1600, avg: {} })).toBe('Held for 1.6 s')
    }
  })
})
