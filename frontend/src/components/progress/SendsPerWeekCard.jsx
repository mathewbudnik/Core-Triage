import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import CardLabel from '../ui/CardLabel'
import Segmented from '../ui/Segmented'
import { TrendingDown, TrendingUp } from '../../icons'
import { TIMING, useReducedTransition } from '../../lib/motion'
import { weeklyBars } from '../../lib/progressStats'

const RANGES = [
  { value: '4w', label: '4 Weeks' },
  { value: '12w', label: '12 Weeks' },
  { value: 'year', label: 'Year' },
]

function TrendLine({ trend }) {
  if (!trend) return null
  if (trend.direction === 'same') return <p className="mt-1 text-sm text-ink-soft">Same as last period</p>
  const up = trend.direction === 'up'
  const Icon = up ? TrendingUp : TrendingDown
  return (
    <p className={`mt-1 flex items-center gap-1.5 text-sm ${up ? 'text-primary' : 'text-ink-soft'}`}>
      <Icon size={16} aria-hidden="true" />
      {`${up ? 'Up' : 'Down'} ${trend.pct}% on last period`}
    </p>
  )
}

/** Sends per week (or month for Year) with a change-on-last-period line. */
export default function SendsPerWeekCard({ logs, discipline, todayIso, limitReached }) {
  const [range, setRange] = useState('12w')
  const transition = useReducedTransition(TIMING.standard)
  const { bars, trend } = useMemo(
    () => weeklyBars(logs, discipline, range, todayIso, { limitReached }),
    [logs, discipline, range, todayIso, limitReached],
  )
  const tallest = Math.max(...bars.map((b) => b.total))

  return (
    <div className="card p-5">
      <CardLabel>SENDS PER WEEK</CardLabel>
      <TrendLine trend={trend} />
      <div className="mt-3">
        <Segmented id="progress-range" value={range} options={RANGES} onChange={setRange} compact dense />
      </div>
      <div className="mt-4 flex h-32 items-end gap-1.5">
        {bars.map((b) => (
          <div key={b.key} className="flex h-full flex-1 items-end">
            <motion.div
              role="img"
              aria-label={b.aria}
              title={b.aria}
              className={`w-full rounded-t-[4px] ${b.total === 0 ? 'bg-line' : b.isLatest ? 'bg-primary' : 'bg-primary/30'}`}
              initial={{ height: 0 }}
              animate={b.total === 0 ? { height: 2 } : { height: `${(b.total / tallest) * 100}%` }}
              transition={transition}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5">
        {bars.map((b) => (
          <span key={b.key} className="flex-1 overflow-visible whitespace-nowrap text-[11px] text-ink-muted" aria-hidden="true">
            {b.label}
          </span>
        ))}
      </div>
      {tallest === 0 && <p className="mt-3 text-[15px] text-ink-soft">No {discipline} sends in this range yet.</p>}
    </div>
  )
}
