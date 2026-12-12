import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { getReadiness } from '../../api'
import { TIMING, useReducedTransition } from '../../lib/motion'
import CardLabel from '../ui/CardLabel'
import CheckInCard from './CheckInCard'
import ReadinessCard from './ReadinessCard'
import ReadinessDetail from './ReadinessDetail'

export default function ReadinessSection({ today }) {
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

  let body = null
  if (status === 'loading') {
    body = <div className="ct-surface p-5 min-h-[140px]" aria-busy="true" />
  } else if (status === 'error') {
    body = (
      <section className="ct-surface p-5">
        <CardLabel>Readiness</CardLabel>
        <p className="ct-body mt-2">Couldn't load readiness</p>
        <button type="button" className="btn-secondary mt-3" onClick={load}>Retry</button>
      </section>
    )
  } else if (showCard) {
    body = <ReadinessCard data={data} onOpen={() => setOpen(true)} />
  } else {
    body = (
      <CheckInCard
        today={today}
        injury={data.active_injury}
        initial={data.checked_in ? data.checkin : undefined}
        focusOnMount={editing}
        onCancel={data.checked_in ? () => setEditing(false) : undefined}
        onSaved={() => { setEditing(false); load() }}
      />
    )
  }

  return (
    <div className="mb-6">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={key}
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
