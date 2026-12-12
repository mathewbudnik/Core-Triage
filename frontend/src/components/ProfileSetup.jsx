import { useMemo, useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check } from '../icons'
import { saveProfile, getTrainingLogs } from '../api'
import { deriveStyleProfile } from '../lib/styleProfile'
import { getStyleLabel } from '../lib/styleColors'
import { UnitToggle, MeasurementField, defaultUnit } from './Measurements'
import { tokenForGrade } from '../lib/tier'
import { EXPERIENCE_LEVELS, DISCIPLINES, EQUIPMENT, WEAKNESSES, GOALS, WEEKDAYS } from '../data/profileOptions'
import { TIMING } from '../lib/motion'
import { COLORS } from '../styles/tokens'

// ── Static option data ─────────────────────────────────────────────────────
const BOULDER_GRADES = ['V0','V1','V2','V3','V4','V5','V6','V7','V8','V9','V10','V11','V12','V13','V14','V15','V16','V17']
const ROUTE_GRADES   = ['5.9','5.10a','5.10b','5.10c','5.10d','5.11a','5.11b','5.11c','5.11d','5.12a','5.12b','5.12c','5.12d','5.13a','5.13b','5.13c','5.13d','5.14a','5.14b','5.14c','5.14d','5.15a']

// ── Reusable inline atoms ──────────────────────────────────────────────────
function ProgressBar({ pct }) {
  return (
    <div className="h-1 bg-ink/[0.10] rounded-full overflow-hidden">
      <motion.div
        className="h-full bg-primary"
        initial={false}
        animate={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
        transition={TIMING.quick}
      />
    </div>
  )
}

function StepHeader({ stepIndex, totalSteps, title, subtitle }) {
  return (
    <div className="mb-5">
      <p className="ct-meta ct-tnum">
        Step {stepIndex + 1} of {totalSteps}
      </p>
      <h2 className="mt-1.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.02em] leading-[1.1] text-ink">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-2 ct-body-soft">
          {subtitle}
        </p>
      )}
    </div>
  )
}

// One row in a single-select list. Ruled rows with a square mark on the right.
function SelectRow({ label, sub, selected, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="w-full flex items-center justify-between gap-3 py-4 px-1
                 text-left border-b border-line hover:bg-ink/[0.03] transition-colors"
    >
      <div className="min-w-0">
        <p className="text-[15px] font-semibold leading-tight text-ink">
          {label}
        </p>
        {sub && (
          <p className="text-[14px] text-ink-muted leading-snug mt-0.5">
            {sub}
          </p>
        )}
      </div>
      <span
        aria-hidden="true"
        className={`w-5 h-5 rounded-[3px] inline-flex items-center justify-center shrink-0 border-[1.5px] ${
          selected ? 'bg-primary border-primary text-on-primary' : 'border-line-strong'
        }`}
      >
        {selected && <Check size={13} strokeWidth={3} />}
      </span>
    </button>
  )
}

// Multi-select chip that lays out in a wrap grid. Solid ink when picked.
function MultiPill({ label, selected, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`px-3.5 py-2 rounded-[3px] border text-[14px] transition-colors ${
        selected ? 'bg-primary border-primary text-on-primary font-medium' : 'border-line-strong text-ink hover:border-primary'
      }`}
    >
      {label}
    </button>
  )
}

// Grade slider: the grade in serif, in its colour on the grade ramp.
function GradeSlider({ value, options, onChange }) {
  const idx = Math.max(0, options.indexOf(value))
  const color = tokenForGrade(value).c
  return (
    <div className="px-1">
      <div className="flex items-baseline justify-between mb-4">
        <p className="text-[44px] font-bold leading-none ct-tnum" style={{ color }}>
          {value}
        </p>
        <p className="ct-meta ct-tnum">
          {idx + 1} of {options.length}
        </p>
      </div>
      <input
        type="range"
        min={0}
        max={options.length - 1}
        value={idx}
        onChange={(e) => onChange(options[+e.target.value])}
        className="w-full"
        style={{ accentColor: COLORS.primary }}
      />
      <div className="flex justify-between mt-2 ct-meta ct-tnum">
        <span>{options[0]}</span>
        <span>{options[Math.floor(options.length / 2)]}</span>
        <span>{options[options.length - 1]}</span>
      </div>
    </div>
  )
}

// 7-day weekday picker. Picked days turn solid ink.
function WeekdayPicker({ value, onToggle }) {
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {WEEKDAYS.map((d) => {
        const selected = value.includes(d.value)
        return (
          <button
            key={d.value}
            type="button"
            onClick={() => onToggle(d.value)}
            aria-pressed={selected}
            aria-label={d.value.charAt(0).toUpperCase() + d.value.slice(1)}
            className={`flex items-center justify-center py-3 rounded-[3px] border min-h-[52px] text-[14px] transition-colors ${
              selected ? 'bg-primary border-primary text-on-primary font-semibold' : 'border-line-strong text-ink-soft hover:border-primary'
            }`}
          >
            {d.label}
          </button>
        )
      })}
    </div>
  )
}

// Numeric slider with a big value display (used for session length).
function NumberSlider({ value, min, max, step = 5, unit, onChange, hint }) {
  return (
    <div className="px-1">
      <div className="flex items-baseline justify-between mb-4">
        <p className="text-[44px] font-bold leading-none text-ink ct-tnum">
          {value} <span className="font-sans text-[15px] font-medium text-ink-soft">{unit}</span>
        </p>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
        className="w-full"
        style={{ accentColor: COLORS.primary }}
      />
      <div className="flex justify-between mt-2 ct-meta ct-tnum">
        <span>{min} {unit}</span>
        <span>{Math.round((min + max) / 2)} {unit}</span>
        <span>{max} {unit}</span>
      </div>
      {hint && <p className="ct-meta mt-3">{hint}</p>}
    </div>
  )
}

// ── Component ──────────────────────────────────────────────────────────────
// 10 steps: experience, body, discipline, boulder grade, route grade,
// training days, session length, equipment, weaknesses, goal. The "body"
// step (1) collects height + ape index so they're available app-wide —
// Movement Analyzer uses them for body-relative rule calibration; future
// training-rec features will use them for grade normalization + reach.
const TOTAL_STEPS = 10

export default function ProfileSetup({ onComplete }) {
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [logs, setLogs] = useState(null)   // null = not loaded; [] = loaded empty

  useEffect(() => {
    let cancelled = false
    getTrainingLogs(60)
      .then((data) => { if (!cancelled) setLogs(data || []) })
      .catch(() => { if (!cancelled) setLogs([]) })
    return () => { cancelled = true }
  }, [])

  const styleProfile = useMemo(
    () => logs ? deriveStyleProfile(logs) : null,
    [logs],
  )

  useEffect(() => {
    if (!styleProfile || styleProfile.confidence === 'low') return
    if (!styleProfile.weakest) return
    const map = { power: 'power', dynamic: 'power', technical: 'technique', endurance: 'endurance' }
    const w = map[styleProfile.weakest]
    if (!w) return
    setForm((f) =>
      f.weaknesses.includes(w) ? f : { ...f, weaknesses: [...f.weaknesses, w] }
    )
  }, [styleProfile])

  const [form, setForm] = useState({
    experience_level: '',
    primary_discipline: '',
    max_grade_boulder: 'V4',
    max_grade_route: '5.11a',
    training_days: ['monday', 'wednesday', 'saturday'],
    session_length_min: 90,
    equipment: [],
    weaknesses: [],
    primary_goal: '',
    goal_grade: '',
    // Body measurements — used by Movement Analyzer + future
    // training rec features. Stored as integer cm. Optional: the
    // wizard's body step can be skipped without blocking completion.
    height_cm: null,
    ape_index_cm: null,
    unit_preference: defaultUnit(),
  })

  const setField = (key, val) => setForm((f) => ({ ...f, [key]: val }))
  const toggleList = (key, val) => setForm((f) => {
    const cur = f[key] || []
    return { ...f, [key]: cur.includes(val) ? cur.filter((v) => v !== val) : [...cur, val] }
  })

  // Per-step gating. Optional steps (body measurements, equipment,
  // weaknesses) always advance.
  function canAdvance() {
    switch (step) {
      case 0: return !!form.experience_level
      case 1: return true                                                  // body measurements optional
      case 2: return !!form.primary_discipline
      case 3: return !!form.max_grade_boulder
      case 4: return !!form.max_grade_route
      case 5: return (form.training_days?.length || 0) >= 1
      case 6: return !!form.session_length_min
      case 7: return true                                                  // equipment is optional
      case 8: return true                                                  // weaknesses is optional
      case 9: return !!form.primary_goal
      default: return false
    }
  }

  async function handleFinish() {
    setSaving(true)
    setError(null)
    try {
      const years_climbing = EXPERIENCE_LEVELS.find((l) => l.value === form.experience_level)?.years ?? 3
      const payload = { ...form, years_climbing }
      await saveProfile(payload)
      onComplete(payload)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  function next() {
    if (!canAdvance()) return
    if (step === TOTAL_STEPS - 1) { handleFinish(); return }
    setStep((s) => s + 1)
  }
  function back() {
    setStep((s) => Math.max(0, s - 1))
  }

  const pct = ((step + 1) / TOTAL_STEPS) * 100
  const isLast = step === TOTAL_STEPS - 1

  const stepBody = useMemo(() => {
    switch (step) {
      case 0: return (
        <>
          <StepHeader stepIndex={step} totalSteps={TOTAL_STEPS}
                      title="How long have you been climbing?"
                      subtitle="Sessions and intensity are set to your level." />
          <div>
            {EXPERIENCE_LEVELS.map((o) => (
              <SelectRow key={o.value} label={o.label} sub={o.sub}
                         selected={form.experience_level === o.value}
                         onClick={() => setField('experience_level', o.value)} />
            ))}
          </div>
        </>
      )
      case 1: return (
        <>
          <StepHeader stepIndex={step} totalSteps={TOTAL_STEPS}
                      title="A bit about your body"
                      subtitle="Optional. The clip analyzer uses these to read your movement against your own proportions." />
          <div className="flex items-center justify-end mb-3">
            <UnitToggle
              unit={form.unit_preference || 'cm'}
              onChange={(u) => setField('unit_preference', u)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <MeasurementField
              label={`Height (${form.unit_preference || 'cm'})`}
              unit={form.unit_preference || 'cm'}
              valueCm={form.height_cm}
              placeholder={form.unit_preference === 'in' ? '69' : '175'}
              onCommitCm={(cm) => setField('height_cm', cm)}
            />
            <MeasurementField
              label={`Ape index (${form.unit_preference || 'cm'})`}
              hint="Arm span minus height."
              unit={form.unit_preference || 'cm'}
              valueCm={form.ape_index_cm}
              placeholder="0"
              onCommitCm={(cm) => setField('ape_index_cm', cm)}
              allowNegative
            />
          </div>
          <p className="text-[13px] text-ink-muted mt-3 leading-snug">
            Don't have the numbers handy? Skip it and add them later in Settings.
          </p>
        </>
      )
      case 2: return (
        <>
          <StepHeader stepIndex={step} totalSteps={TOTAL_STEPS}
                      title="What do you climb most?"
                      subtitle="Your plan leans on the skills it rewards." />
          <div>
            {DISCIPLINES.map((o) => (
              <SelectRow key={o.value} label={o.label} sub={o.sub}
                         selected={form.primary_discipline === o.value}
                         onClick={() => setField('primary_discipline', o.value)} />
            ))}
          </div>
        </>
      )
      case 3: return (
        <>
          <StepHeader stepIndex={step} totalSteps={TOTAL_STEPS}
                      title="What's your hardest boulder send?"
                      subtitle="Roughly the grade you've sent more than once." />
          <GradeSlider value={form.max_grade_boulder} options={BOULDER_GRADES}
                       onChange={(v) => setField('max_grade_boulder', v)} />
        </>
      )
      case 4: return (
        <>
          <StepHeader stepIndex={step} totalSteps={TOTAL_STEPS}
                      title="What's your hardest route send?"
                      subtitle="If you don't climb routes, leave it where it is." />
          <GradeSlider value={form.max_grade_route} options={ROUTE_GRADES}
                       onChange={(v) => setField('max_grade_route', v)} />
        </>
      )
      case 5: return (
        <>
          <StepHeader stepIndex={step} totalSteps={TOTAL_STEPS}
                      title="Which days can you climb?"
                      subtitle="Your plan won't put anything on the days you leave off." />
          <WeekdayPicker value={form.training_days}
                         onToggle={(v) => toggleList('training_days', v)} />
          <p className="ct-meta ct-tnum mt-4">
            {form.training_days.length} day{form.training_days.length === 1 ? '' : 's'} a week
          </p>
        </>
      )
      case 6: return (
        <>
          <StepHeader stepIndex={step} totalSteps={TOTAL_STEPS}
                      title="How long is a typical session?"
                      subtitle="Each workout is sized to fit." />
          <NumberSlider value={form.session_length_min} min={30} max={180} step={15} unit="min"
                        onChange={(v) => setField('session_length_min', v)}
                        hint="Includes warm-up and cool-down." />
        </>
      )
      case 7: return (
        <>
          <StepHeader stepIndex={step} totalSteps={TOTAL_STEPS}
                      title="What gear can you use?"
                      subtitle="Optional. Leave it blank for bodyweight exercises only." />
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT.map((e) => (
              <MultiPill key={e.value} label={e.label}
                         selected={form.equipment.includes(e.value)}
                         onClick={() => toggleList('equipment', e.value)} />
            ))}
          </div>
        </>
      )
      case 8: {
        const conf = styleProfile?.confidence
        const weakLabel = getStyleLabel(styleProfile?.weakest)
        const domLabel  = getStyleLabel(styleProfile?.dominant)
        return (
          <>
            <StepHeader stepIndex={step} totalSteps={TOTAL_STEPS}
                        title="What do you want to improve?"
                        subtitle="Optional. Sessions lean into these." />

            {conf === 'medium' && weakLabel && (
              <div className="mb-5 pl-3 border-l-4 border-primary">
                <p className="ct-body-soft">
                  From <b className="ct-tnum font-semibold text-ink">{styleProfile.total}</b> tagged climbs, your
                  weakest style looks like <b className="font-semibold text-ink">{weakLabel}</b>.
                  It&apos;s picked below. Change it if it&apos;s wrong.
                </p>
              </div>
            )}

            {conf === 'high' && weakLabel && domLabel && (
              <div className="mb-5 pl-3 border-l-4 border-primary">
                <p className="ct-body-soft">
                  From <b className="ct-tnum font-semibold text-ink">{styleProfile.total}</b> tagged climbs, you
                  lean <b className="font-semibold text-ink">{domLabel}</b> and{' '}
                  <b className="font-semibold text-ink">{weakLabel}</b> is your gap.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {WEAKNESSES.map((w) => (
                <MultiPill key={w.value} label={w.label}
                           selected={form.weaknesses.includes(w.value)}
                           onClick={() => toggleList('weaknesses', w.value)} />
              ))}
            </div>
          </>
        )
      }
      case 9: return (
        <>
          <StepHeader stepIndex={step} totalSteps={TOTAL_STEPS}
                      title="What are you working toward?"
                      subtitle="Pick one for the next four weeks." />
          <div>
            {GOALS.map((g) => (
              <SelectRow key={g.value} label={g.label} sub={g.sub}
                         selected={form.primary_goal === g.value}
                         onClick={() => setField('primary_goal', g.value)} />
            ))}
          </div>
          {form.primary_goal === 'grade_progression' && (
            <div className="mt-5">
              <label htmlFor="goal-grade" className="label">Target grade</label>
              <input
                id="goal-grade"
                type="text"
                placeholder="V6 or 5.12b"
                value={form.goal_grade}
                onChange={(e) => setField('goal_grade', e.target.value)}
                className="input-base"
              />
            </div>
          )}
        </>
      )
      default: return null
    }
  }, [step, form, styleProfile])

  return (
    <div className="relative max-w-lg mx-auto px-4 py-6 md:py-10 min-h-[calc(100dvh-8rem-env(safe-area-inset-bottom))] md:min-h-[calc(100vh-4rem)] flex flex-col">
      {/* Top progress + Train title */}
      <div className="mb-6">
        <p className="text-[15px] font-semibold text-ink mb-3 px-1">Set up your training plan</p>
        <ProgressBar pct={pct} />
      </div>

      {/* Step body */}
      <div className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={TIMING.quick}
          >
            {stepBody}
          </motion.div>
        </AnimatePresence>

        {error && (
          <p role="alert" className="mt-5 text-[14px] text-danger">{error}</p>
        )}
      </div>

      {/* Bottom action bar: above the fixed mobile BottomNav, flush on desktop. */}
      <div className="sticky bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-3 z-10 ct-glass-sheet rounded-2xl mt-6 py-3 px-3
                      flex items-center gap-3">
        <button
          type="button"
          onClick={back}
          disabled={step === 0 || saving}
          className="btn-secondary py-3 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Back
        </button>
        <button
          type="button"
          onClick={next}
          disabled={!canAdvance() || saving}
          className="btn-primary flex-1 py-3 text-[15px]"
        >
          {saving ? 'Building your plan' : isLast ? 'Build my plan' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
