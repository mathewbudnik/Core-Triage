import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { pickRecoverSource, isActiveTriage } from './recoverSource'

const NOW = new Date('2026-12-12T12:00:00Z')
const daysAgo = (n) => new Date(NOW.getTime() - n * 86400000).toISOString()

const plan = { id: 7, region: 'Finger', plan_started_at: daysAgo(10) }
const diag = (level = 'mild') => ({ severity: { level }, buckets: [] })
const cachedFor = (region, level = 'mild') => ({
  result: diag(level), form: { region }, savedAt: daysAgo(2), sessionId: 'sess-1',
})

const pick = (over = {}) => pickRecoverSource({
  signedIn: true, plan: null, navResult: null, navForm: null,
  cached: null, recent: [], now: NOW, ...over,
})

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(NOW) })
afterEach(() => { vi.useRealTimers() })

describe('isActiveTriage', () => {
  it('accepts a known region within 90 days', () => {
    expect(isActiveTriage({ injury_area: 'Finger', created_at: daysAgo(30) })).toBe(true)
  })
  it('rejects old, unknown-region or missing triages', () => {
    expect(isActiveTriage({ injury_area: 'Finger', created_at: daysAgo(120) })).toBe(false)
    expect(isActiveTriage({ injury_area: 'Toe', created_at: daysAgo(1) })).toBe(false)
    expect(isActiveTriage(null)).toBe(false)
  })
})

describe('pickRecoverSource', () => {
  it('plan with no diagnosis is active from the plan', () => {
    const r = pick({ plan })
    expect(r).toEqual({
      kind: 'active',
      triage: { id: 7, injury_area: 'Finger', created_at: plan.plan_started_at },
      diagnosis: null, diagnosisForm: null, savedSessionId: null, fromPlan: true,
    })
  })

  it('plan id falls back to "plan"', () => {
    const r = pick({ plan: { region: 'Finger', plan_started_at: daysAgo(3) } })
    expect(r.triage.id).toBe('plan')
  })

  it('plan plus cached diagnosis for the same region shows the diagnosis', () => {
    const cached = cachedFor('Finger')
    const r = pick({ plan, cached })
    expect(r.kind).toBe('active')
    expect(r.fromPlan).toBe(true)
    expect(r.diagnosis).toBe(cached.result)
    expect(r.diagnosisForm).toBe(cached.form)
    expect(r.savedSessionId).toBe('sess-1')
  })

  it('plan plus cached diagnosis for another region ignores the diagnosis', () => {
    const r = pick({ plan, cached: cachedFor('Shoulder') })
    expect(r.kind).toBe('active')
    expect(r.triage.injury_area).toBe('Finger')
    expect(r.diagnosis).toBeNull()
    expect(r.diagnosisForm).toBeNull()
    expect(r.savedSessionId).toBeNull()
    expect(r.fromPlan).toBe(true)
  })

  it('plan plus nav diagnosis for another region follows the nav region', () => {
    const navResult = diag()
    const navForm = { region: 'Shoulder' }
    const r = pick({ plan, navResult, navForm, cached: cachedFor('Finger') })
    expect(r.kind).toBe('active')
    expect(r.triage.injury_area).toBe('Shoulder')
    expect(r.triage.created_at).toBe(NOW.toISOString())
    expect(r.diagnosis).toBe(navResult)
    expect(r.diagnosisForm).toBe(navForm)
    expect(r.savedSessionId).toBeNull()
    expect(r.fromPlan).toBe(false)
  })

  it('plan plus nav diagnosis for the same region stays plan driven', () => {
    const navResult = diag()
    const r = pick({ plan, navResult, navForm: { region: 'Finger' } })
    expect(r.fromPlan).toBe(true)
    expect(r.triage.created_at).toBe(plan.plan_started_at)
    expect(r.diagnosis).toBe(navResult)
  })

  it('nav severe diagnosis is severe with or without a plan', () => {
    const navResult = diag('severe')
    const navForm = { region: 'Shoulder' }
    for (const p of [null, plan]) {
      const r = pick({ plan: p, navResult, navForm })
      expect(r).toEqual({
        kind: 'severe', region: 'Shoulder', diagnosis: navResult,
        diagnosisForm: navForm, savedSessionId: null,
      })
    }
  })

  it('cached severe diagnosis with no plan is severe', () => {
    const cached = cachedFor('Wrist', 'severe')
    const r = pick({ cached })
    expect(r.kind).toBe('severe')
    expect(r.region).toBe('Wrist')
    expect(r.savedSessionId).toBe('sess-1')
  })

  it('cached severe diagnosis for another region loses to the plan', () => {
    const r = pick({ plan, cached: cachedFor('Wrist', 'severe') })
    expect(r.kind).toBe('active')
    expect(r.diagnosis).toBeNull()
  })

  it('signed out with cached non-severe diagnosis uses savedAt', () => {
    const cached = cachedFor('Elbow')
    const r = pick({ signedIn: false, cached })
    expect(r.kind).toBe('active')
    expect(r.fromPlan).toBe(false)
    expect(r.triage).toEqual({ id: 'pending', injury_area: 'Elbow', created_at: cached.savedAt })
    expect(r.diagnosis).toBe(cached.result)
    expect(r.savedSessionId).toBe('sess-1')
  })

  it('signed in never falls back to recent checks (no severity on session rows)', () => {
    const recent = [{ id: 3, injury_area: 'Knee', created_at: daysAgo(20) }]
    expect(pick({ recent })).toEqual({ kind: 'empty' })
  })

  it('nav diagnosis uses the cached sessionId when the cache is for the same region', () => {
    const navResult = diag()
    const r = pick({ navResult, navForm: { region: 'Elbow' }, cached: cachedFor('Elbow') })
    expect(r.diagnosis).toBe(navResult)
    expect(r.savedSessionId).toBe('sess-1')
    const p = pick({ plan, navResult: diag(), navForm: { region: 'Finger' }, cached: cachedFor('Finger') })
    expect(p.savedSessionId).toBe('sess-1')
    const s = pick({ navResult: diag('severe'), navForm: { region: 'Elbow' }, cached: cachedFor('Elbow') })
    expect(s.savedSessionId).toBe('sess-1')
  })

  it('nav diagnosis ignores a cached sessionId for another region', () => {
    const r = pick({ navResult: diag(), navForm: { region: 'Elbow' }, cached: cachedFor('Wrist') })
    expect(r.savedSessionId).toBeNull()
  })

  it('signed out may fall back to a recent check under 90 days', () => {
    const recent = [{ id: 3, injury_area: 'Knee', created_at: daysAgo(20) }]
    const r = pick({ signedIn: false, recent })
    expect(r).toEqual({
      kind: 'active',
      triage: { id: 3, injury_area: 'Knee', created_at: recent[0].created_at },
      diagnosis: null, diagnosisForm: null, savedSessionId: null, fromPlan: false,
    })
  })

  it('ignores recent checks over 90 days and regions without a plan', () => {
    expect(pick({ signedIn: false, recent: [{ id: 1, injury_area: 'Knee', created_at: daysAgo(100) }] }).kind).toBe('empty')
    expect(pick({ signedIn: false, recent: [{ id: 2, injury_area: 'Toe', created_at: daysAgo(2) }] }).kind).toBe('empty')
  })

  it('returns empty when there is nothing', () => {
    expect(pick()).toEqual({ kind: 'empty' })
  })
})
