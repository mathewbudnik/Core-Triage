import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { getReadiness } from '../../api'
import { TIMING, useReducedTransition } from '../../lib/motion'
import CardLabel from '../ui/CardLabel'
import CheckInCard from './CheckInCard'
import ReadinessCard from './ReadinessCard'
import ReadinessDetail from './ReadinessDetail'

/**
 * Today's readiness: the check-in until it's done, then the score.
 * `variant="strip"` is the compact card; `"hero"` is Home's large ring, with
 * `extra` (the small rings) under the advice in both states.
 */
export default function ReadinessSection({ today, variant = 'strip', extra = null }) {
  const [state, setState] = useState({ status: 'loading', data: null })
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const enter = useReducedTransition(TIMING.standard)
  const exit = useReducedTransition(TIMING.exit)

  const load = useCallback(() => {
    setState({ status: 'loading', data: null })
    return getReadiness(today).then(
      (data) => setState({ status: 'ready', data }),
      () => setState({ status: 'error', data: null }),
    )
  }, [today])

  useEffect(() => {
    let cancelled = false
    getReadiness(today).then(
      (data) => { if (!cancelled) setState({ status: 'ready', data }) },
      () => { if (!cancelled) setState({ status: 'error', data: null }) },
    )
    return () => { cancelled = true }
  }, [today])

  const { status, data } = state
  const showCard = status === 'ready' && data.checked_in && !editing
  const key = status === 'ready' ? (showCard ? 'card' : 'checkin') : status
  const hero = variant === 'hero'

  let body = null
  if (status === 'loading') {
    body = <div className={`ct-surface p-5 ${hero ? 'min-h-[260px] h-full' : 'min-h-[140px]'}`} aria-busy="true" />
  } else if (status === 'error') {
    body = (
      <section className={`ct-surface p-5 ${hero ? 'h-full' : ''}`}>
        <CardLabel as="h2">Readiness</CardLabel>
        <p className="ct-body mt-2">Couldn't load readiness</p>
        <button type="button" className="btn-secondary mt-3" onClick={load}>Retry</button>
      </section>
    )
  } else if (showCard) {
    body = <ReadinessCard data={data} onOpen={() => setOpen(true)} variant={variant} extra={hero ? extra : null} />
  } else {
    body = (
      <CheckInCard
        today={today}
        injury={data.active_injury}
        initial={data.checked_in ? data.checkin : undefined}
        focusOnMount={editing}
        onCancel={data.checked_in ? () => setEditing(false) : undefined}
        onSaved={() => { setEditing(false); load() }}
        footer={hero ? extra : null}
        className={hero ? 'h-full' : ''}
      />
    )
  }

  return (
    <div className={hero ? 'h-full' : 'mb-6'}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={key}
          className={hero ? 'h-full' : undefined}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: enter }}
          exit={{ opacity: 0, transition: exit }}
        >
          {body}
        </motion.div>
      </AnimatePresence>
      <AnimatePresence>
        {open && status === 'ready' && data.checked_in && (
          <ReadinessDetail
            data={data}
            onClose={() => setOpen(false)}
            onEditCheckin={() => { setOpen(false); setEditing(true) }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
