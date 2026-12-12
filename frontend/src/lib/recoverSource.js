import { REHAB_REGIONS } from './pickFeatured'
import { rehabProgress } from './rehabHeuristic'

// 90-day cutoff: Phase 1 (14d) + Phase 2 (28d) + Phase 3 cap (~48d more).
export function isActiveTriage(triage) {
  if (!triage) return false
  if (!REHAB_REGIONS.has(triage.injury_area)) return false
  const rp = rehabProgress(triage.created_at)
  return !!rp && rp.days <= 90
}

const isSevere = (diagnosis) => diagnosis?.severity?.level === 'severe'

// Decide what Recover shows. Order:
//   1. a diagnosis from navigation state (a check just submitted)
//   2. a saved rehab plan (a cached diagnosis shows only for the plan region)
//   3. a cached diagnosis
//   4. the latest qualifying past check (signed out only)
//   5. empty
// A severe diagnosis that drives the page returns kind severe.
export function pickRecoverSource({ signedIn, plan, navResult, navForm, cached, recent, now }) {
  const planTriage = plan
    ? { id: plan.id ?? 'plan', injury_area: plan.region, created_at: plan.plan_started_at }
    : null

  let shown = null // { diagnosis, form, fromCache }
  if (navResult && navForm?.region) {
    shown = { diagnosis: navResult, form: navForm, fromCache: false }
  } else if (cached?.result && cached.form?.region
      && (!plan || cached.form.region === plan.region)) {
    shown = { diagnosis: cached.result, form: cached.form, fromCache: true }
  }

  // A nav diagnosis has no session id of its own, but the check writes the
  // cache with one just before navigating, so reuse it for the same region.
  const savedSessionId = shown
    ? (shown.fromCache || cached?.form?.region === navForm?.region ? (cached?.sessionId ?? null) : null)
    : null

  if (shown && isSevere(shown.diagnosis)) {
    return {
      kind: 'severe',
      region: shown.form.region,
      diagnosis: shown.diagnosis,
      diagnosisForm: shown.form,
      savedSessionId,
    }
  }

  // A plan drives the page unless a fresh diagnosis is for another region.
  if (planTriage && (!shown || shown.form.region === plan.region)) {
    return {
      kind: 'active',
      triage: planTriage,
      diagnosis: shown?.diagnosis ?? null,
      diagnosisForm: shown?.form ?? null,
      savedSessionId,
      fromPlan: true,
    }
  }

  if (shown) {
    return {
      kind: 'active',
      triage: {
        id: 'pending',
        injury_area: shown.form.region,
        created_at: shown.fromCache ? cached.savedAt : now.toISOString(),
      },
      diagnosis: shown.diagnosis,
      diagnosisForm: shown.form,
      savedSessionId,
      fromPlan: false,
    }
  }

  if (planTriage) {
    return {
      kind: 'active', triage: planTriage, diagnosis: null,
      diagnosisForm: null, savedSessionId: null, fromPlan: true,
    }
  }

  // Session rows carry no severity, so a signed in user never falls back to
  // them: a severe check could otherwise become a page with exercises.
  const past = signedIn ? null : (recent || []).find(isActiveTriage)
  if (past) {
    return {
      kind: 'active',
      triage: { id: past.id, injury_area: past.injury_area, created_at: past.created_at },
      diagnosis: null,
      diagnosisForm: null,
      savedSessionId: null,
      fromPlan: false,
    }
  }

  return { kind: 'empty' }
}
