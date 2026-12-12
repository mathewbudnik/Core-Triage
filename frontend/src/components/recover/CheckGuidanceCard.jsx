import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import CardLabel from '../ui/CardLabel'
import { AlertTriangle, XCircle, ChevronDown } from '../../icons'
import { ResultsHero, ActionPlan, OtherPossibilities } from '../TriageDiagnosis'
import SavedToHistoryBanner from '../SavedToHistoryBanner'
import { useReducedTransition, TIMING } from '../../lib/motion'

// The backend sends 'When to get checked'; 'When to escalate' is kept for older data.
const ESCALATE_KEYS = ['When to escalate', 'When to get checked']
const AVOID_KEYS = ['What to avoid for now', 'Avoid']

function formatDate(value) {
  if (!value) return ''
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

function GuidanceList({ title, items, Icon }) {
  return (
    <div className="mt-5 pt-4 border-t border-line-strong">
      <p className="flex items-center gap-1.5 text-[14px] font-semibold mb-1.5 text-danger">
        <Icon size={14} strokeWidth={2.4} />
        {title}
      </p>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-[15px] text-ink-soft leading-relaxed">
            <span className="mt-1.5 w-1 h-1 rounded-full shrink-0 bg-danger" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * The guidance from the injury check. The severity line, the hero, the avoid
 * list and the escalation list are always visible; the rest of the plan and the other
 * possibilities sit behind a disclosure.
 *
 * Without a diagnosis in hand it shows only when the plan started, and a
 * link to run a new check. No guidance is invented.
 */
export default function CheckGuidanceCard({
  diagnosis, diagnosisForm, region, planStartedAt, signedIn, savedSessionId, onLoginClick, defaultOpen = false,
}) {
  const [open, setOpen] = useState(defaultOpen)
  const quick = useReducedTransition(TIMING.quick)

  if (!diagnosis) {
    const started = formatDate(planStartedAt)
    return (
      <div className="card p-5">
        <CardLabel>FROM YOUR CHECK</CardLabel>
        {started && <p className="ct-body-soft mt-2">{`Your plan started on ${started}.`}</p>}
        <Link to="/triage" className="mt-3 inline-block text-sm font-semibold text-primary underline underline-offset-4">Run a new check</Link>
      </div>
    )
  }

  const plan = diagnosis.plan
  const severe = diagnosis.severity?.level === 'severe'
  const listKeys = (keys) => keys.filter((k) => Array.isArray(plan?.[k]) && plan[k].length > 0)
  const escalateKeys = listKeys(ESCALATE_KEYS)
  const avoidKeys = listKeys(AVOID_KEYS)
  const shownAbove = new Set([...ESCALATE_KEYS, ...AVOID_KEYS])
  const restOfPlan = plan
    ? Object.fromEntries(Object.entries(plan).filter(([k]) => !shownAbove.has(k)))
    : null

  return (
    <div className="card p-5">
      <CardLabel>FROM YOUR CHECK</CardLabel>
      <div className="mt-2">
        <ResultsHero result={diagnosis} form={diagnosisForm} />
      </div>

      {avoidKeys.map((key) => (
        <GuidanceList key={key} title={key} items={plan[key]} Icon={XCircle} />
      ))}

      {escalateKeys.map((key) => (
        <GuidanceList key={key} title={key} items={plan[key]} Icon={AlertTriangle} />
      ))}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mt-4 flex items-center gap-1 text-[13px] font-semibold text-primary"
      >
        <span>{open ? 'Hide the full guidance' : 'Show the full guidance'}</span>
        <ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="guidance"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={quick}
            className="overflow-hidden"
          >
            <div className="mt-4 space-y-6">
              <ActionPlan plan={restOfPlan} />
              <OtherPossibilities buckets={diagnosis.buckets} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {signedIn && savedSessionId && (
        <div className="mt-4"><SavedToHistoryBanner sessionId={savedSessionId} /></div>
      )}
      {!signedIn && !severe && onLoginClick && (
        <div className="mt-6 pt-4 border-t border-line">
          <p className="text-[15px] font-semibold text-ink">Keep this plan</p>
          <p className="ct-body-soft mt-1">Log in to save it and check off exercises each day.</p>
          <button type="button" onClick={onLoginClick} className="btn-secondary mt-3">Log in</button>
        </div>
      )}
    </div>
  )
}
