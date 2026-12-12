import { useState, useCallback } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { triageIntake, saveSession, createRehabPlan, closeRehabPlan } from '../api'
import { saveLastTriage } from '../lib/lastTriage'
import { pruneForZone } from '../lib/checkSteps'
import { useMediaQuery } from '../hooks/useIsDesktop'
import BodyDiagram from './BodyDiagram'
import CardLabel from './ui/CardLabel'
import CheckPanel from './triage/CheckPanel'
import CheckSheet from './triage/CheckSheet'
import DiagnosisView from './triage/DiagnosisView'
import { buildSignalsFreeText, chipStructuredFields } from '../data/signalChips'

// One route, /triage. Step, pick and result live in state, so a refresh
// starts over. From lg the panel sits beside the map; below lg it opens as a
// bottom sheet. State lives here, so crossing the breakpoint keeps the step.

const INITIAL_FORM = {
  region: '', onset: '', mechanism: '', pain_type: '',
  severity: 5, swelling: 'No', bruising: 'No',
  numbness: 'No', weakness: 'None', instability: 'No', free_text: '',
  which_finger: '', finger_location: '', grip_mode: '',
  signal_chips: [],
}

const HINT = 'Tap where it hurts. Use Back for your back, glutes and hamstrings.'
const INFO = 'A few quick questions, about two minutes. You get the likely injury, the signs that mean stop, and a rehab plan you can start today.'

export default function TriageTab({ k, user }) {
  const location = useLocation()
  const navigate = useNavigate()
  const isDesktop = useMediaQuery('(min-width: 1024px)')

  const [form, setForm]       = useState(INITIAL_FORM)
  // The last tap ({ id, label, zone }) titles the panel; the last tap with a
  // zone is what "Continue" returns to after a Head tap.
  const [picked, setPicked]   = useState(null)
  const [bodyPick, setBodyPick] = useState(null)
  const [step, setStep]       = useState('area')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult]   = useState(null)
  const [error, setError]     = useState(null)
  // The form as sent. The map stays live in flight, so the diagnosis, download
  // and /recover hand-off read this, not `form`.
  const [submittedForm, setSubmittedForm] = useState(null)

  // Stable setter — only depends on setForm which is stable from useState.
  const set = useCallback((key, value) => setForm((f) => ({ ...f, [key]: value })), [])

  // A Head tap only changes `picked`; the panel shows Area for it without
  // moving the step, so "Continue" resumes where the user was.
  const handlePick = useCallback((region) => {
    if (loading) return
    setError(null)
    setPicked(region)
    if (region.zone) {
      setStep('area')
      setBodyPick(region)
      setForm((f) => pruneForZone(f, region.zone))
    }
    if (!isDesktop) setSheetOpen(true)
  }, [isDesktop, loading])

  const closeSheet = useCallback(() => setSheetOpen(false), [])

  const continueCheck = () => {
    setPicked(bodyPick)
    setSheetOpen(true)
  }

  const editAnswers = () => {
    setError(null)
    setResult(null)
    setStep('onset')
    if (!isDesktop) setSheetOpen(true)
  }

  const newCheck = () => {
    setForm(INITIAL_FORM)
    setPicked(null)
    setBodyPick(null)
    setStep('area')
    setSheetOpen(false)
    setResult(null)
    setError(null)
  }

  const handleSubmit = useCallback(async () => {
    setLoading(true)
    setError(null)
    setSubmittedForm(form)
    try {
      // Synthesize free_text from selected chips (+ any optional typed text).
      // The classifier in src/triage.py reads free_text via _keyword_affirmed,
      // so chip phrases must contain the matching substrings — see
      // signalChips.js and tests/test_signal_chips_keywords.py.
      const synthesizedFreeText = buildSignalsFreeText(form.signal_chips, form.free_text)
      const chipFields = chipStructuredFields(form.signal_chips)

      const data = await triageIntake({
        ...form,
        ...chipFields,
        free_text: synthesizedFreeText,
        // The form no longer asks for pain type, but /api/triage requires a
        // non-empty value, so send a neutral one.
        pain_type: form.pain_type || 'Not specified',
        severity: Number(form.severity),
        which_finger: form.which_finger || '',
        finger_location: form.finger_location || '',
        grip_mode: form.grip_mode || '',
        k,
      })
      setResult(data)

      // Best-effort session save for signed-in users (non-fatal on failure —
      // free-tier limit / network blip; /recover's sessionStorage fallback covers it).
      // Capture the returned row id so /recover can show "Saved to history.
      // Undo?" and back the undo with a real deleteSession call.
      let savedSessionId = null
      if (user) {
        try {
          const saved = await saveSession({
            injury_area: form.region,
            pain_level:  Number(form.severity),
            pain_type:   form.pain_type,
            onset:       form.onset,
            // Full intake snapshot — backend persists it as JSONB so the
            // History detail view can re-derive the full diagnosis later.
            intake_json: { ...form, severity: Number(form.severity) },
          })
          savedSessionId = saved?.id ?? null
        } catch (_) { /* swallowed */ }
      }

      // Persist a durable rehab plan for signed-in, non-severe diagnoses so
      // Recover loads it on its own (cross-device). Severe diagnoses are a
      // clinical referral, NOT a self-managed plan — never create one.
      const isSevere = data?.severity?.level === 'severe'
      if (user && !isSevere) {
        try {
          await createRehabPlan({ region: form.region, session_id: savedSessionId })
        } catch (_) { /* swallowed — sessionStorage fallback still works */ }
      }
      // A severe result for a region with a plan ends that plan, so Recover
      // stops showing its exercises once this tab's cache is gone.
      if (user && isSevere) {
        try {
          await closeRehabPlan({ region: form.region })
        } catch (_) { /* swallowed */ }
      }

      // sessionStorage cache so refreshing /recover keeps the diagnosis.
      saveLastTriage({
        result: data,
        form: { region: form.region, severity: form.severity, onset: form.onset },
        sessionId: savedSessionId,
      })
      // NOTE: we deliberately do NOT navigate here. The diagnosis reveals
      // inline in the DiagnosisView. The "Open my rehab plan" CTA below
      // is what navigates to /recover.
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [form, k, user])

  const shown = submittedForm ?? form
  const openRehabPlan = useCallback(() => {
    if (!result) return
    navigate('/recover', {
      state: {
        triageResult: result,
        triageForm:   { region: shown.region, severity: shown.severity, onset: shown.onset },
      },
    })
  }, [result, shown.region, shown.severity, shown.onset, navigate])

  // /triage/card, /triage/results and any other sub-path land on /triage.
  if (location.pathname.replace(/\/+$/, '') !== '/triage') {
    return <Navigate to="/triage" replace />
  }

  if (result) {
    return (
      <div className="p-4 md:p-8 max-w-[720px] mx-auto">
        <DiagnosisView
          form={shown}
          result={result}
          onEdit={editAnswers}
          onNewCheck={newCheck}
          onOpenRehabPlan={openRehabPlan}
        />
      </div>
    )
  }

  const panelProps = {
    picked, form, step, loading, error,
    onChange: set, onStep: setStep, onSubmit: handleSubmit,
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <header className="mb-6">
        <CardLabel>Injury check</CardLabel>
        <h1 className="ct-display mt-1">Where does it hurt?</h1>
      </header>

      {isDesktop ? (
        <div className="grid grid-cols-[1fr_400px] gap-6 items-start">
          <div className="card p-6">
            <BodyDiagram pickedZone={form.region || null} onPick={handlePick} />
          </div>
          <div className="space-y-4">
            <CheckPanel {...panelProps} />
            <div className="card p-4 flex items-start gap-3">
              <span className="mt-1.5 w-2 h-2 rounded-full bg-primary shrink-0" aria-hidden="true" />
              <p className="text-sm text-ink-soft">{INFO}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="card p-4 sm:p-6 space-y-4">
          {/* Capped so the figure, hint and Continue fit above the tab bar on a 375x812 phone. */}
          <BodyDiagram
            pickedZone={form.region || null}
            onPick={handlePick}
            svgClassName="max-h-[calc(100dvh-460px-env(safe-area-inset-bottom))] min-h-[240px]"
          />
          <p className="text-sm text-ink-soft text-center">{HINT}</p>
          {/* Stays mounted (hidden) while the sheet is open so the sheet can
              hand focus back to it on close. */}
          {form.region && bodyPick && (
            <button
              type="button"
              className={`btn-primary w-full ${sheetOpen ? 'invisible' : ''}`}
              aria-hidden={sheetOpen || undefined}
              tabIndex={sheetOpen ? -1 : undefined}
              onClick={continueCheck}
            >
              {`Continue: ${bodyPick.label}`}
            </button>
          )}
        </div>
      )}

      <AnimatePresence>
        {!isDesktop && sheetOpen && (
          <CheckSheet key="check-sheet" {...panelProps} onClose={closeSheet} />
        )}
      </AnimatePresence>
    </div>
  )
}
