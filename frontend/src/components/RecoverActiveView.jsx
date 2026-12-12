import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { EXERCISES } from '../data/exercises'
import { rehabProgress } from '../lib/rehabHeuristic'
import { stagger } from '../lib/motion'
import { useMediaQuery } from '../hooks/useIsDesktop'
import RecoverHeader from './recover/RecoverHeader'
import TodayCard from './recover/TodayCard'
import RehabPhasesCard from './recover/RehabPhasesCard'
import LastSevenCard from './recover/LastSevenCard'
import CheckGuidanceCard from './recover/CheckGuidanceCard'

const SHELL = 'px-4 md:px-8 py-6 md:py-10 max-w-5xl mx-auto text-ink'

export function RecoverFooter() {
  return (
    <p className="mt-8 pt-4 border-t border-line-strong ct-body-soft">
      Something new hurts?{' '}
      <Link to="/triage" className="font-medium text-primary underline underline-offset-4">Run another check</Link>.
      {' '}Your current plan stays.
    </p>
  )
}

/**
 * Recover with an active injury, or a severe result (guidance only).
 *
 * Props:
 *   severe:         true for a severe diagnosis: no exercises, guidance open
 *   triage:         { id, injury_area, created_at }
 *   diagnosis:      rich triage result or null
 *   diagnosisForm:  { region, ... } or null
 *   savedSessionId: id of the just-saved check, for the undo banner
 *   signedIn, onLoginClick
 *   checked:        Set of exercise keys done today
 *   onToggle:       (exerciseKey, region, phase) => void
 *   recovering:     { phase, last7 } from the server plan, or null
 *   progressLoading: true while today's check-offs are still loading
 */
export default function RecoverActiveView({
  severe = false, triage, diagnosis, diagnosisForm, savedSessionId = null,
  signedIn, onLoginClick, checked, onToggle, recovering, progressLoading = false,
}) {
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const reduce = useReducedMotion()
  const region = triage.injury_area

  const rp = rehabProgress(triage.created_at)
  const serverPhase = recovering?.phase ?? null
  const phase = serverPhase?.phase ?? rp?.phase ?? 1
  const dayInPhase = serverPhase?.day_in_phase ?? rp?.dayInPhase ?? 1
  const phaseLength = serverPhase?.phase_length ?? rp?.phaseLength ?? 14

  const exercises = useMemo(() => {
    const list = EXERCISES[region]?.[phase] || []
    return list.map((ex) => ({ ...ex, _key: `${region}:${phase}:${ex.name}` }))
  }, [region, phase])
  const hasExercises = !severe && exercises.length > 0

  const guidance = (
    <CheckGuidanceCard
      diagnosis={diagnosis}
      diagnosisForm={diagnosisForm}
      region={region}
      planStartedAt={triage.created_at}
      signedIn={signedIn}
      savedSessionId={savedSessionId}
      onLoginClick={onLoginClick}
      defaultOpen={severe}
    />
  )

  const card = (i, key, node) => (
    <motion.div key={key} {...(reduce ? {} : stagger(i))}>{node}</motion.div>
  )

  // The server last7 predates a check-off made on this page, so once today's
  // progress has loaded, today's tile is done if the server says so or the
  // user has checked something.
  const last7Data = useMemo(() => {
    const l = recovering?.last7
    if (!l) return null
    if (progressLoading || checked.size === 0) return l
    const days = [...l.days.slice(0, -1), true]
    return { days, count: days.filter(Boolean).length }
  }, [recovering, progressLoading, checked])

  if (severe) {
    return (
      <div className={SHELL}>
        <RecoverHeader title={`${region} check`} showNewCheck={isDesktop} />
        {card(0, 'check', guidance)}
        <RecoverFooter />
      </div>
    )
  }

  const today = hasExercises && (
    <TodayCard
      phase={phase}
      exercises={exercises}
      checked={checked}
      region={region}
      onToggle={(ex) => onToggle(ex._key, region, phase)}
    />
  )
  const rehab = <RehabPhasesCard phase={phase} dayInPhase={dayInPhase} phaseLength={phaseLength} region={region} />
  const last7 = last7Data ? <LastSevenCard last7={last7Data} today={new Date()} /> : null

  let body
  if (isDesktop) {
    const left = hasExercises ? [['today', today]] : [['check', guidance]]
    const right = [['rehab', rehab], ['last7', last7], ...(hasExercises ? [['check', guidance]] : [])]
    body = (
      <div className="grid grid-cols-[1.45fr_1fr] gap-4 items-start">
        <div className="space-y-4">{left.map(([k, n], i) => card(i, k, n))}</div>
        <div className="space-y-4">{right.filter(([, n]) => n).map(([k, n], i) => card(i + 1, k, n))}</div>
      </div>
    )
  } else {
    const all = [['today', hasExercises ? today : null], ['rehab', rehab], ['last7', last7], ['check', guidance]]
    body = <div className="space-y-4">{all.filter(([, n]) => n).map(([k, n], i) => card(i, k, n))}</div>
  }

  return (
    <div className={SHELL}>
      <RecoverHeader title={`${region} rehab`} showNewCheck={isDesktop} />
      {!hasExercises && (
        <p className="ct-body-soft -mt-3 mb-6">Read the guidance below and follow the plan it gives you.</p>
      )}
      {body}
      <RecoverFooter />
    </div>
  )
}
