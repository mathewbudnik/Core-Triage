import { useState, useEffect, useCallback } from 'react'
import { Loader2 } from '../icons'
import { getPyramid } from '../api'
import { tokenForGrade } from '../lib/tier'
import { COLORS } from '../styles/tokens'
import SectionHeading from './ui/SectionHeading'

/**
 * One row in the pyramid: grade, a bar in that grade's colour (the flash
 * share in ochre at the left), and the send count. Bar width is relative to
 * the busiest grade in the column. Projects only show as a count.
 */
function PyramidRow({ grade, s, f, p, maxRowTotal }) {
  const token = tokenForGrade(grade)
  const total = Math.max(0, s)
  const flashPct = total > 0 ? (f / total) * 100 : 0
  const barPct   = maxRowTotal > 0 ? (total / maxRowTotal) * 100 : 0
  return (
    <div className="grid grid-cols-[44px,1fr,auto] items-center gap-3 py-1">
      <span className="text-[15px] font-bold text-ink ct-tnum">{grade}</span>
      <div className="h-4 bg-ink/[0.06] rounded-[2px] overflow-hidden">
        {total > 0 && (
          <div className="h-full flex transition-[width] duration-standard" style={{ width: `${barPct}%` }}>
            {f > 0 && <span className="h-full" style={{ width: `${flashPct}%`, background: COLORS.accent }} />}
            <span className="h-full flex-1" style={{ background: token.c }} />
          </div>
        )}
      </div>
      <span className="text-[13px] text-ink-soft ct-tnum text-right min-w-[72px]">
        {total > 0 ? total : 'none'}
        {f > 0 && <span className="text-ink-muted">, {f} flash{f === 1 ? '' : 'ed'}</span>}
        {p > 0 && <span className="block text-[12px] text-ink-muted">{p} project{p === 1 ? '' : 's'}</span>}
      </span>
    </div>
  )
}

/** One discipline's pyramid, hardest grade at the top. */
function PyramidColumn({ label, data }) {
  if (!data || (!data.grades?.length && !data.hardest_send && !data.hardest_flash)) {
    return (
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold text-ink mb-1">{label}</p>
        <p className="ct-body-soft">Nothing logged yet.</p>
      </div>
    )
  }
  const rowsTopDown = [...data.grades].reverse()
  const maxRowTotal = Math.max(1, ...data.grades.map((g) => g.s))
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-baseline justify-between mb-2">
        <p className="text-[15px] font-semibold text-ink">{label}</p>
        <p className="text-[13px] text-ink-muted">
          {data.hardest_send && <>Hardest {data.hardest_send}</>}
          {data.hardest_flash && data.hardest_flash !== data.hardest_send && <>, flashed {data.hardest_flash}</>}
        </p>
      </div>
      {rowsTopDown.map((g) => (
        <PyramidRow key={g.grade} grade={g.grade} s={g.s} f={g.f} p={g.p} maxRowTotal={maxRowTotal} />
      ))}
    </div>
  )
}

export default function GradePyramidCard() {
  const [windowKey, setWindowKey] = useState(() => {
    try { return localStorage.getItem('ct_pyramid_window') || 'month' } catch { return 'month' }
  })
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    getPyramid({ window: windowKey })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [windowKey])

  useEffect(() => { load() }, [load])

  function pickWindow(w) {
    setWindowKey(w)
    try { localStorage.setItem('ct_pyramid_window', w) } catch {}
  }

  const empty = !loading && !error && data
    && !data.boulder?.grades?.length
    && !data.route?.grades?.length

  const toggle = (
    <div className="inline-flex border border-line-strong rounded-md overflow-hidden text-[13px]" role="group" aria-label="Time range">
      {[['month', '30 days'], ['all', 'All time']].map(([k, label]) => (
        <button
          key={k}
          type="button"
          onClick={() => pickWindow(k)}
          aria-pressed={windowKey === k}
          className={`px-3 py-1 font-medium transition-colors ${
            windowKey === k ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )

  return (
    <div>
      <SectionHeading title="Grade pyramid" subtitle="Sends per grade. The ochre part of each bar is flashes." action={toggle} />
      {loading && <div className="py-6 flex justify-center"><Loader2 size={16} className="animate-spin text-accent" /></div>}
      {error && <p className="text-sm text-danger">{error}</p>}
      {empty && <p className="ct-body-soft">No climbs logged yet. Log a bouldering or route session to start your pyramid.</p>}
      {!loading && !error && !empty && data && (
        <div className="flex flex-col sm:flex-row gap-8">
          <PyramidColumn label="Boulder" data={data.boulder} />
          <PyramidColumn label="Routes" data={data.route} />
        </div>
      )}
    </div>
  )
}
