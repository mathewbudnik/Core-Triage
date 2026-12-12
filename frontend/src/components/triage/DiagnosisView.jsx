import { useMemo } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import TriageHero from './TriageHero'
import TriageDifferentials from './TriageDifferentials'
import TriageAnswersStrip from './TriageAnswersStrip'
import TriageActionsBar from './TriageActionsBar'
import CardLabel from '../ui/CardLabel'
import { AlertTriangle } from '../../icons'
import { stagger } from '../../lib/motion'
import { COLORS } from '../../styles/tokens'
import {
  buildHero, buildAnswersStrip, buildDifferentials, downloadGuidance,
} from '../../lib/triageDiagnosis'

// Post-submit diagnosis: one column of cards that rise 60ms apart. On severe
// the red flag card comes first and the only way on is urgent care.
export default function DiagnosisView({ form, result, onEdit, onNewCheck, onOpenRehabPlan }) {
  const reduce = useReducedMotion()
  const severity = result?.severity?.level || 'moderate'
  const severe = severity === 'severe'
  const hero = useMemo(() => buildHero(result), [result])
  const answers = useMemo(() => buildAnswersStrip(form), [form])
  const diffs   = useMemo(() => buildDifferentials(result), [result])

  let n = 0
  const rise = () => (reduce ? {} : stagger(n++))

  return (
    <div className="space-y-4">
      {severe && (
        <motion.section {...rise()} className="card" style={{ borderColor: `${COLORS.danger}66` }}>
          <h2 className="flex items-center gap-1.5 text-[14px] font-semibold" style={{ color: COLORS.danger }}>
            <AlertTriangle size={16} strokeWidth={2.4} />
            See a clinician before you climb on this
          </h2>
          <p className="ct-body mt-2">{hero.redFlagBody || hero.why}</p>
          <button
            type="button"
            onClick={onOpenRehabPlan}
            className="btn-primary mt-4 w-full h-12"
            style={{ backgroundColor: COLORS.danger }}
          >
            Find urgent care
          </button>
        </motion.section>
      )}

      {answers.length > 0 && (
        <motion.section {...rise()} className="card">
          <TriageAnswersStrip answers={answers} onEdit={onEdit} onNewCheck={onNewCheck} />
        </motion.section>
      )}

      <motion.section {...rise()} className="card">
        <TriageHero
          severity={severity}
          title={hero.title}
          why={severe && !hero.redFlagBody ? '' : hero.why}
          actions={hero.actions}
        />
      </motion.section>

      {diffs.length > 0 && (
        <motion.section {...rise()} className="card">
          <CardLabel as="h2">Other possibilities</CardLabel>
          <TriageDifferentials items={diffs} />
        </motion.section>
      )}

      <motion.div {...rise()}>
        <TriageActionsBar
          primaryLabel={severe ? undefined : 'Open my rehab plan'}
          onPrimary={onOpenRehabPlan}
          onOverflow={() => downloadGuidance(form, result)}
        />
      </motion.div>
    </div>
  )
}
