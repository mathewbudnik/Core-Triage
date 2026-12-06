import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { EXERCISES } from '../data/exercises'
import { rehabProgress } from '../lib/rehabHeuristic'
import RecoverExerciseCard from './RecoverExerciseCard'
import TriageDiagnosis from './TriageDiagnosis'
import SavedToHistoryBanner from './SavedToHistoryBanner'
import RecoverRecoveringStrip from './RecoverRecoveringStrip'
import SectionHeading from './ui/SectionHeading'
import TickNumber from './ui/TickNumber'

/**
 * Recover with an active injury: the region and rehab phase up top, today's
 * exercises as a checklist, then the guidance from the injury check.
 *
 * When the region has no structured exercises for this phase, the checklist
 * is skipped and the guidance stands alone.
 *
 * Props:
 *   triage:         { id, injury_area, created_at }
 *   diagnosis:      optional rich triage result (matches_if, buckets, plan)
 *   diagnosisForm:  { region, severity, onset }
 *   savedSessionId: id of the just-saved check, for the undo banner
 *   signedIn:       boolean, gates the sign-in prompt
 *   onLoginClick:   () => void
 *   checked:        Set<string> of exercise keys checked today
 *   onToggle:       (exerciseKey, region, phase) => void
 *   recovering:     { phase, last7 } from the server, or null
 */
export default function RecoverActiveView({
  triage,
  diagnosis,
  diagnosisForm,
  savedSessionId = null,
  signedIn,
  onLoginClick,
  checked,
  onToggle,
  recovering,
}) {
  const region = triage.injury_area
  const rp = rehabProgress(triage.created_at)
  const serverPhase = recovering?.phase ?? null
  const phase = serverPhase?.phase ?? rp?.phase ?? 1
  const dayInPhase = serverPhase?.day_in_phase ?? rp?.dayInPhase ?? 1
  const phaseLength = serverPhase?.phase_length ?? rp?.phaseLength ?? 14

  // Composite key per exercise, the same shape stored in rehab_progress.
  const exercises = useMemo(() => {
    const list = EXERCISES[region]?.[phase] || []
    return list.map((ex) => ({ ...ex, _key: `${region}:${phase}:${ex.name}` }))
  }, [region, phase])

  const hasExercises = exercises.length > 0
  const doneCount = exercises.filter((e) => checked.has(e._key)).length
  const pctDone = hasExercises ? Math.round((doneCount / exercises.length) * 100) : 0

  return (
    <div className="px-4 md:px-8 py-6 md:py-10 max-w-5xl mx-auto text-ink">
      <section>
        <p className="text-[13px] text-ink-muted">Recovering</p>
        <h1 className="ct-display mt-1">{region}</h1>
        <p className="ct-body mt-3 max-w-xl">
          {hasExercises
            ? `Phase ${phase}, day ${dayInPhase} of ${phaseLength}. Keep pain at 3 out of 10 or lower while you work.`
            : 'Read the guidance below and follow the plan it gives you.'}
        </p>
        {recovering && (
          <div className="mt-6">
            <RecoverRecoveringStrip serverPhase={serverPhase} last7={recovering.last7} region={region} />
          </div>
        )}
      </section>

      <div className="mt-12 grid md:grid-cols-[1fr,1fr] gap-x-12 gap-y-12">
        {hasExercises && (
          <section className="ct-section">
            <SectionHeading
              title="Today's exercises"
              subtitle="Check them off as you go. The list resets at midnight."
              action={<span className="text-[13px] text-ink-soft ct-tnum"><TickNumber value={doneCount} /> of {exercises.length}</span>}
            />
            <div className="h-1 bg-ink/10 rounded-[1px] overflow-hidden mb-1" aria-hidden="true">
              <div className="h-full bg-sage transition-[width] duration-fill" style={{ width: `${pctDone}%` }} />
            </div>
            <div>
              {exercises.map((ex) => (
                <RecoverExerciseCard
                  key={ex._key}
                  exercise={ex}
                  region={region}
                  checked={checked.has(ex._key)}
                  onToggle={() => onToggle(ex._key, region, phase)}
                />
              ))}
            </div>
          </section>
        )}

        {diagnosis && (
          <section className={`ct-section ${hasExercises ? '' : 'md:col-span-2'}`}>
            <SectionHeading title="Your guidance" />
            <TriageDiagnosis result={diagnosis} form={diagnosisForm} />
            {signedIn && savedSessionId && (
              <div className="mt-4"><SavedToHistoryBanner sessionId={savedSessionId} /></div>
            )}
            {!signedIn && onLoginClick && (
              <div className="mt-6 pt-4 border-t border-line">
                <p className="text-[15px] font-semibold text-ink">Keep this plan</p>
                <p className="ct-body-soft mt-1">Log in to save it and check off exercises each day.</p>
                <button type="button" onClick={onLoginClick} className="btn-secondary mt-3">Log in</button>
              </div>
            )}
          </section>
        )}
      </div>

      <p className="mt-12 pt-4 border-t border-line-strong ct-body-soft">
        Something new hurts?{' '}
        <Link to="/triage" className="font-medium text-accent underline underline-offset-4">Run another check</Link>.
        Your current plan stays.
      </p>
    </div>
  )
}
