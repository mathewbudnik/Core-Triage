import { useState } from 'react'
import { motion } from 'framer-motion'
import CardLabel from '../ui/CardLabel'
import { TIMING, useReducedTransition } from '../../lib/motion'

/** Sends per grade, hardest first: flashes in orange, other sends in green. Tap a row for detail. */
export default function PyramidCard({ rows, discipline }) {
  const [sel, setSel] = useState(null)
  const transition = useReducedTransition(TIMING.standard)

  const widest = Math.max(1, ...rows.map((r) => r.total))
  const pick = sel && sel.discipline === discipline ? rows.find((r) => r.grade === sel.grade) : undefined
  const selected = pick?.grade ?? null
  const detail = (r) => `${r.grade}: ${r.total} ${r.total === 1 ? 'send' : 'sends'}, ${r.f} flashed`
  const footer = pick ? `${detail(pick)}.` : 'Tap a grade for the detail.'

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <CardLabel>GRADE PYRAMID</CardLabel>
        <span className="flex items-center gap-1.5 text-xs text-ink-muted">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-orange" aria-hidden="true" />
          Flashes
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="mt-3 text-[15px] text-ink-soft">No {discipline} sends in the last 12 weeks.</p>
      ) : (
        <>
          <div className="mt-3 space-y-1.5">
            {rows.map((r) => (
              <button
                key={r.grade}
                type="button"
                aria-label={detail(r)}
                aria-pressed={selected === r.grade}
                onClick={() => setSel(selected === r.grade ? null : { discipline, grade: r.grade })}
                className={`flex w-full items-center gap-3 transition-opacity ${selected && selected !== r.grade ? 'opacity-50' : ''}`}
              >
                <span className="w-12 text-left text-sm font-bold text-ink">{r.grade}</span>
                <span className="flex h-5 flex-1 items-center justify-center">
                  <motion.span
                    className="h-full rounded-l-[4px] bg-orange"
                    initial={{ width: 0 }}
                    animate={{ width: `${(r.f / widest) * 100}%` }}
                    transition={transition}
                  />
                  <motion.span
                    className={`h-full bg-primary ${r.f > 0 ? 'rounded-r-[4px]' : 'rounded-[4px]'}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${((r.s - r.f) / widest) * 100}%` }}
                    transition={transition}
                  />
                </span>
                <span className="w-8 text-right text-sm text-ink-muted">{r.total}</span>
              </button>
            ))}
          </div>
          <p aria-live="polite" className="mt-3 text-[13px] text-ink-muted">{footer}</p>
        </>
      )}
    </div>
  )
}
