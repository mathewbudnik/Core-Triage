import { useCallback, useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import CardLabel from '../ui/CardLabel'
import ChipGroup from './ChipGroup'
import PainSlider from './PainSlider'
import TriageFingerDetails from './TriageFingerDetails'
import DiagnosisSkeleton from './DiagnosisSkeleton'
import { ArrowLeft, X } from '../../icons'
import { stepsFor } from '../../lib/checkSteps'
import { PAGE, TIMING, useReducedTransition } from '../../lib/motion'
import {
  ONSET_OPTIONS, mechanismsFor,
  WHICH_FINGER_OPTIONS, FINGER_LOCATION_OPTIONS, GRIP_MODE_OPTIONS,
} from '../../data/triageOptions'
import { ZONE_TEXT, HEAD_TEXT } from '../../data/triageZones'
import { chipsForRegion } from '../../data/signalChips'

const ADVANCE_MS = 180

const TITLES = {
  onset: 'When did it start?',
  mechanism: 'What were you doing?',
  fingerDetails: 'Finger details',
  pain: 'How bad is it right now?',
  anythingElse: 'Anything else?',
}

function Segment({ filled }) {
  const reduce = useReducedMotion()
  return (
    <span
      data-filled={filled ? 'true' : 'false'}
      className={`h-1 flex-1 rounded-full ${filled ? 'bg-primary' : 'bg-line'} ${reduce ? '' : 'transition-colors ease-out'}`}
      style={reduce ? undefined : { transitionDuration: `${TIMING.quick.duration * 1000}ms` }}
    />
  )
}

function NextButton({ onClick, disabled = false }) {
  return (
    <button type="button" className="btn-primary" disabled={disabled} onClick={onClick}>
      Next
    </button>
  )
}

export default function CheckPanel({
  picked, form, step, onChange, onStep, onSubmit, loading, error, inSheet, onClose,
}) {
  const steps = stepsFor(form.region || null)
  // A Head tap shows Area without moving the step, so returning to the body
  // pick resumes where the user was.
  const isHead = !!picked && !picked.zone
  const view = isHead ? 'area' : step
  const idx = Math.max(0, steps.indexOf(view))
  const slide = useReducedTransition(TIMING.standard)
  const prevIdx = useRef(idx)
  const direction = idx >= prevIdx.current ? 1 : -1
  const timer = useRef(null)

  // The focused control unmounts on every step change, which would drop focus
  // to <body> and out of the sheet. The new title takes it, except on first mount.
  const mounted = useRef(false)
  useEffect(() => { mounted.current = true }, [])
  const titleRef = useCallback((el) => {
    if (el && mounted.current) el.focus({ preventScroll: true })
  }, [])

  useEffect(() => { prevIdx.current = idx }, [idx])
  useEffect(() => () => clearTimeout(timer.current), [view, form.region])

  const goNext = () => onStep(steps[idx + 1])
  const goBack = () => onStep(steps[idx - 1])

  // Single-choice steps: a new pick sets the field and moves on after 180ms.
  // Re-tapping the current answer changes nothing.
  const pickSingle = (key, current) => (value) => {
    if (value === current) return
    onChange(key, value)
    clearTimeout(timer.current)
    timer.current = setTimeout(goNext, ADVANCE_MS)
  }

  const hasZone = !!picked && !!picked.zone
  const canSubmit = !!(form.onset && form.mechanism && form.severity != null)

  function renderBody() {
    switch (view) {
      case 'area':
        if (!picked) {
          return <p className="text-sm text-ink-soft">Use Back for your back, glutes and hamstrings.</p>
        }
        return (
          <div className="space-y-4">
            <p className="text-sm text-ink-soft">{isHead ? HEAD_TEXT : ZONE_TEXT[picked.zone]}</p>
            {hasZone && <NextButton onClick={goNext} />}
            {inSheet && (
              <button type="button" className="btn-secondary" onClick={onClose}>
                Pick a different area
              </button>
            )}
          </div>
        )
      case 'onset':
        return (
          <div className="space-y-4">
            <ChipGroup options={ONSET_OPTIONS} value={form.onset} onChange={pickSingle('onset', form.onset)} />
            {form.onset && <NextButton onClick={goNext} />}
          </div>
        )
      case 'mechanism':
        return (
          <div className="space-y-4">
            <ChipGroup
              options={mechanismsFor(form.region)}
              value={form.mechanism}
              onChange={pickSingle('mechanism', form.mechanism)}
            />
            {form.mechanism && <NextButton onClick={goNext} />}
          </div>
        )
      case 'fingerDetails':
        return (
          <div className="space-y-4">
            <TriageFingerDetails
              whichFingerOptions={WHICH_FINGER_OPTIONS}
              fingerLocationOptions={FINGER_LOCATION_OPTIONS}
              gripModeOptions={GRIP_MODE_OPTIONS}
              whichFinger={form.which_finger}
              fingerLocation={form.finger_location}
              gripMode={form.grip_mode}
              onChange={onChange}
              onSkip={goNext}
            />
            <NextButton onClick={goNext} />
          </div>
        )
      case 'pain':
        return (
          <div className="space-y-4">
            <PainSlider
              value={Number(form.severity ?? 0)}
              unset={form.severity == null}
              onChange={(n) => onChange('severity', n)}
            />
            <NextButton onClick={goNext} disabled={form.severity == null} />
          </div>
        )
      case 'anythingElse':
        return (
          <div className="space-y-4">
            <p className="text-sm text-ink-soft">Pick any that fit, or skip this.</p>
            <ChipGroup
              multi
              options={chipsForRegion(form.region).map((c) => ({ value: c.id, label: c.label }))}
              value={form.signal_chips}
              onChange={(ids) => onChange('signal_chips', ids)}
            />
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <button type="button" className="btn-primary" disabled={!canSubmit} onClick={onSubmit}>
              Get my guidance
            </button>
          </div>
        )
      default:
        return null
    }
  }

  const title = view === 'area' ? (picked ? picked.label : 'Tap where it hurts') : TITLES[view]

  return (
    // In a sheet the glass sheet is the surface, so the panel drops its card.
    <div className={inSheet ? 'space-y-4' : 'card p-5 sm:p-6 space-y-4'}>
      <div className="flex items-center gap-3">
        {idx > 0 && !loading && (
          <button type="button" onClick={goBack} className="btn-secondary !px-3 !py-1.5">
            <ArrowLeft size={14} aria-hidden="true" />
            Back
          </button>
        )}
        <CardLabel>{`STEP ${idx + 1} OF ${steps.length}`}</CardLabel>
        {inSheet && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ml-auto w-10 h-10 rounded-full bg-paper border border-line flex items-center justify-center text-ink-soft hover:text-ink transition-colors"
            style={{ touchAction: 'manipulation' }}
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="flex gap-1.5" aria-hidden="true">
        {steps.map((s, i) => <Segment key={s} filled={i <= idx} />)}
      </div>

      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <motion.div
          key={view}
          custom={direction}
          variants={PAGE}
          initial="enter"
          animate="center"
          exit="exit"
          transition={slide}
          className="space-y-3"
        >
          {view === 'area' && hasZone && <CardLabel color="rgb(var(--ct-accent))">{picked.zone.toUpperCase()}</CardLabel>}
          <h2 ref={titleRef} tabIndex={-1} className="text-[19px] font-bold text-ink -tracking-[0.01em] outline-none">{title}</h2>
          {loading ? <DiagnosisSkeleton /> : renderBody()}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
