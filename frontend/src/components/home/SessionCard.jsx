import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getSessionTypeLabel } from '../../lib/sessionType'
import { COLORS } from '../../styles/tokens'
import { Play } from '../../icons'
import CardLabel from '../ui/CardLabel'
import PrescriptionCard from '../hub/PrescriptionCard'

const PHOTO = 'train'

/** Photo filling its box, fading in over a dark tile once loaded. */
function CardPhoto() {
  const [loaded, setLoaded] = useState(false)
  return (
    <img
      src={`/photos/${PHOTO}.webp`}
      alt=""
      decoding="async"
      onLoad={() => setLoaded(true)}
      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-standard ${loaded ? 'opacity-100' : 'opacity-0'}`}
    />
  )
}

function sessionTitle(session) {
  const label = getSessionTypeLabel(session.type || session.session_type) || 'Session'
  const minutes = session.duration_min || session.duration_minutes
  return minutes ? `${label}, ${minutes} min` : label
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

/** The plan's session today, or a rest day with the next session named. */
function PlanCard({ session, next }) {
  const label = session ? getSessionTypeLabel(session.type || session.session_type) || 'Session' : null
  const finished = !session && !next
  const count = session?.main?.length || 0
  return (
    <section className="relative overflow-hidden rounded-[20px] border border-line bg-tile min-h-[240px] h-full flex flex-col justify-between p-5">
      <CardPhoto />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-bg/10" aria-hidden="true" />
      <div className="relative">
        <span className="ct-glass inline-flex items-center rounded-full px-3 py-1 text-[12px] font-semibold text-ink">
          {session ? `${label} day` : finished ? 'Plan' : 'Rest'}
        </span>
      </div>
      <div className="relative mt-16">
        <CardLabel as="h2" color={COLORS.primary}>Today&apos;s session</CardLabel>
        <div className="flex items-end justify-between gap-3 mt-1">
          <div className="min-w-0">
            <p className="text-[24px] font-bold tracking-[-0.02em] leading-tight text-ink">
              {session ? sessionTitle(session) : finished ? 'Plan finished' : 'Rest day'}
            </p>
            {session && count > 0 && <p className="text-[13px] text-ink-soft mt-1">{plural(count, 'exercise')}</p>}
            {!session && next && <p className="text-[13px] text-ink-soft mt-1">{`Next: ${next.weekday}, ${next.label}`}</p>}
          </div>
          {finished && (
            <Link to="/train" className="text-[13px] font-medium text-accent hover:underline underline-offset-4 shrink-0">
              Build a new plan
            </Link>
          )}
          {session && (
            <Link to="/train" className="btn-primary shrink-0">
              <Play size={14} aria-hidden="true" />
              Start
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}

/** No plan: this week's focus drills, under a short photo header. */
function FocusCard({ rx, hasSends, onCheck, checkingKey }) {
  return (
    <section className="ct-surface overflow-hidden h-full flex flex-col">
      <div className="relative h-24 bg-tile" aria-hidden="true">
        <CardPhoto />
        <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
      </div>
      <div className="p-5 pt-3 flex-1 flex flex-col">
        <CardLabel as="h2">This week&apos;s focus</CardLabel>
        <div className="mt-2 flex-1">
          <PrescriptionCard
            prescription={rx?.prescription}
            gapAxis={rx?.gap_axis}
            hasSends={hasSends}
            onCheck={onCheck}
            checkingKey={checkingKey}
          />
        </div>
        <Link to="/train" className="mt-4 text-[13px] font-medium text-accent hover:underline underline-offset-4">
          Build a training plan
        </Link>
      </div>
    </section>
  )
}

export default function SessionCard({ loading, hasPlan, session, next, rx, hasSends, onCheck, checkingKey }) {
  if (loading) return <div className="ct-surface min-h-[240px] h-full" aria-busy="true" />
  if (hasPlan) return <PlanCard session={session} next={next} />
  return <FocusCard rx={rx} hasSends={hasSends} onCheck={onCheck} checkingKey={checkingKey} />
}
