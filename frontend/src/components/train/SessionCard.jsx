import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Ring from '../ui/Ring'
import CardLabel from '../ui/CardLabel'
import { Check, ChevronDown, Loader2, Play } from '../../icons'
import { COLORS } from '../../styles/tokens'
import { SPRING, TIMING, useReducedTransition } from '../../lib/motion'
import { blocksFor } from '../../lib/trainBlocks'
import { readTicks, toggleTick } from '../../lib/trainTicks'
import { getSessionTypeLabel } from '../../lib/sessionType'

const DAY_NAMES = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
const weekdayOf = (iso) => DAY_NAMES[new Date(iso + 'T00:00:00').getDay()]

function BlockDetail({ block }) {
  if (block.steps) {
    return (
      <ul className="list-disc space-y-1 pl-5 text-sm text-ink-soft">
        {block.steps.map((s, i) => <li key={i}>{s}</li>)}
      </ul>
    )
  }
  const b = block.block || {}
  const rest = b.rest_seconds
  const restText = rest ? (rest >= 60 ? `${Math.round(rest / 60)} min rest` : `${rest}s rest`) : null
  const bits = [b.sets && b.reps ? `${b.sets} × ${b.reps}` : null, restText].filter(Boolean)
  return (
    <div className="space-y-1 text-sm text-ink-soft">
      {b.detail && <p>{b.detail}</p>}
      {bits.length > 0 && <p className="text-ink-muted">{bits.join(' · ')}</p>}
      {b.effort_note && <p className="text-ink-muted">{b.effort_note}</p>}
    </div>
  )
}

function BlockRow({ block, ticked, tickable, open, onToggleOpen, onTick }) {
  const quick = useReducedTransition(TIMING.quick)
  const standard = useReducedTransition(TIMING.standard)
  const exit = useReducedTransition(TIMING.exit)
  return (
    <li className="border-t border-line first:border-t-0">
      <div className="flex items-center gap-3 py-2.5">
        {tickable && (
          <button
            type="button"
            aria-label={ticked ? `Mark ${block.title} not done` : `Mark ${block.title} done`}
            aria-pressed={ticked}
            onClick={onTick}
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${ticked ? 'border-primary bg-primary text-on-primary' : 'border-line-strong'}`}
          >
            {ticked && (
              <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={quick} className="flex">
                <Check size={14} strokeWidth={3} />
              </motion.span>
            )}
          </button>
        )}
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggleOpen}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <span className={`min-w-0 flex-1 truncate text-sm font-semibold ${ticked ? 'text-ink-muted' : 'text-ink'}`}>{block.title}</span>
          {block.measure && <span className="shrink-0 text-xs text-ink-muted">{block.measure}</span>}
          <ChevronDown size={16} className={`shrink-0 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1, transition: standard }}
            exit={{ height: 0, opacity: 0, transition: exit }}
            className="overflow-hidden"
          >
            <div className={`pb-3 ${tickable ? 'pl-9' : ''}`}><BlockDetail block={block} /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}

function DoneRow({ celebrate, logged, onLog }) {
  const checkT = useReducedTransition(SPRING.celebrate)
  const riseT = useReducedTransition(TIMING.standard)
  return (
    <motion.div
      data-celebrate={celebrate ? 'true' : 'false'}
      initial={celebrate ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={riseT}
      className="mt-3 flex items-center gap-3 rounded-2xl border border-line px-3 py-2.5"
    >
      <motion.span
        initial={celebrate ? { scale: 0 } : false}
        animate={{ scale: 1 }}
        transition={checkT}
        className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-on-primary"
      >
        <Check size={14} strokeWidth={3} />
      </motion.span>
      <span className="flex-1 text-sm font-semibold text-ink">Session done.</span>
      {logged
        ? <span className="flex items-center gap-1 text-sm font-semibold text-primary"><Check size={14} strokeWidth={3} />Logged</span>
        : <button type="button" onClick={onLog} className="btn-primary !py-1.5">Log it</button>}
    </motion.div>
  )
}

export default function SessionCard({
  session, dayStatus, isoDate, todayIso, planId, logged, noPlan, generating, planError, planFinished,
  onGenerate, onStart, onLog,
}) {
  const [openKey, setOpenKey] = useState(null)
  const sessionIndex = session?.session_index ?? isoDate
  const storeKey = `${planId}.${sessionIndex}`
  const [seenKey, setSeenKey] = useState(storeKey)
  const [tickState, setTickState] = useState({ k: storeKey, list: null })
  const [celebrateKey, setCelebrateKey] = useState(null)
  const checkT = useReducedTransition(SPRING.celebrate)
  if (seenKey !== storeKey) {
    setSeenKey(storeKey)
    setOpenKey(null)
    setCelebrateKey(null)
  }

  if (noPlan) {
    return (
      <div className="card p-5">
        <CardLabel>YOUR PLAN</CardLabel>
        <h2 className="ct-title mt-1">No plan yet</h2>
        <button type="button" onClick={onGenerate} disabled={generating} className="btn-primary mt-4 flex items-center gap-2">
          {generating && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          {generating ? 'Building your plan' : 'Build my plan'}
        </button>
        {planError && <p role="alert" className="mt-3 text-sm text-danger">{planError}</p>}
      </div>
    )
  }

  if (dayStatus === 'rest' || !session) {
    return (
      <div className="card p-5">
        <h2 className="text-[22px] md:text-2xl font-bold -tracking-[0.02em] text-ink">Rest day</h2>
        <p className="mt-1 text-sm text-ink-soft">Mobility and sleep are the work today.</p>
        {planFinished && <p className="mt-2 text-sm text-ink-muted">Your plan has finished. Build a new one from Edit climbing profile.</p>}
      </div>
    )
  }

  const blocks = blocksFor(session)
  const tickable = dayStatus === 'today' || dayStatus === 'past'
  const ticks = tickable ? (tickState.k === storeKey && tickState.list ? tickState.list : readTicks(planId, sessionIndex)) : []
  const doneCount = blocks.filter((b) => ticks.includes(b.key)).length
  const done = tickable && blocks.length > 0 && doneCount === blocks.length
  const rawType = session.type || session.session_type
  const dur = session.duration_min || session.duration_minutes
  const kicker = dayStatus === 'today' ? 'TODAY' : weekdayOf(isoDate)
  const summary = `${blocks.length} ${blocks.length === 1 ? 'block' : 'blocks'}${dur ? ` · ${dur} min` : ''}`

  const handleTick = (key) => {
    const wasDone = done
    const list = toggleTick(planId, sessionIndex, key)
    setTickState({ k: storeKey, list })
    const nowDone = blocks.length > 0 && blocks.every((b) => list.includes(b.key))
    if (nowDone && !wasDone) setCelebrateKey(storeKey)
    else if (!nowDone) setCelebrateKey(null)
  }

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <CardLabel color={dayStatus === 'today' ? COLORS.primary : undefined}>{kicker}</CardLabel>
          <h2 className="mt-1 text-[22px] md:text-2xl font-bold -tracking-[0.02em] text-ink">{getSessionTypeLabel(rawType) || 'Session'}</h2>
          <p className="ct-body-soft mt-0.5">{summary}</p>
        </div>
        {tickable && blocks.length > 0 && (
          <Ring size={56} stroke={6} pct={(doneCount / blocks.length) * 100} color={done ? COLORS.primary : COLORS.accent} aria-label={`${doneCount} of ${blocks.length} blocks done`}>
            {done ? (
              <motion.span
                data-testid="ring-check"
                initial={celebrateKey === storeKey ? { scale: 0 } : false}
                animate={{ scale: 1 }}
                transition={checkT}
                className="flex text-primary"
              >
                <Check size={22} strokeWidth={3} />
              </motion.span>
            ) : (
              <span className="text-sm font-semibold text-ink">{`${doneCount}/${blocks.length}`}</span>
            )}
          </Ring>
        )}
      </div>

      <ul className="mt-3">
        {blocks.map((b) => (
          <BlockRow
            key={b.key}
            block={b}
            ticked={ticks.includes(b.key)}
            tickable={tickable}
            open={openKey === b.key}
            onToggleOpen={() => setOpenKey(openKey === b.key ? null : b.key)}
            onTick={() => handleTick(b.key)}
          />
        ))}
      </ul>

      {done && (
        <DoneRow
          celebrate={celebrateKey === storeKey}
          logged={logged}
          onLog={() => onLog?.({ sessionType: rawType, duration_min: dur, date: isoDate })}
        />
      )}

      <button type="button" onClick={onStart} className={`${dayStatus === 'today' ? 'btn-primary' : 'btn-secondary'} mt-4 w-full`}>
        {dayStatus === 'today' && <Play size={16} />}
        {dayStatus === 'today' ? 'Start session' : 'View session'}
      </button>
    </div>
  )
}
