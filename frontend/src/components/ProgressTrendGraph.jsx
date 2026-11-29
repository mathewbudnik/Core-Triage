import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { getTrainingLogs } from '../api'
import { vGradeToTier, TIER_TOKENS, V_TIERS } from '../lib/tier'
import SectionHeading from './ui/SectionHeading'

/**
 * Boulder sends per week for the last 8 weeks. Column height is the week's
 * volume; each column is split by grade colour so harder weeks read at a
 * glance.
 */
export default function ProgressTrendGraph() {
  const [loading, setLoading] = useState(true)
  const [weeks, setWeeks] = useState([])

  useEffect(() => {
    getTrainingLogs(200).then((logs) => {
      setWeeks(buildWeeks(logs))
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const max = Math.max(1, ...weeks.map((w) => w.total))
  const total = weeks.reduce((n, w) => n + w.total, 0)

  return (
    <div>
      <SectionHeading
        title="Sends per week"
        subtitle={loading ? null : `${total} boulder sends in the last 8 weeks, coloured by grade.`}
      />
      {loading ? (
        <div className="py-6 flex justify-center"><Loader2 size={16} className="animate-spin text-accent" /></div>
      ) : (
        <div className="flex items-end gap-2 h-[160px] border-b border-line-strong">
          {weeks.map((w) => <WeekColumn key={w.label} week={w} max={max} />)}
        </div>
      )}
      {!loading && (
        <div className="flex gap-2 mt-1.5">
          {weeks.map((w) => <span key={w.label} className="flex-1 text-center text-[12px] text-ink-muted ct-tnum">{w.label}</span>)}
        </div>
      )}
    </div>
  )
}

function WeekColumn({ week, max }) {
  const height = Math.round((week.total / max) * 100)
  return (
    <div className="flex-1 h-full flex flex-col justify-end" title={`${week.total} sends`}>
      {week.total > 0 && (
        <span className="text-center text-[12px] text-ink-soft ct-tnum mb-1">{week.total}</span>
      )}
      <div className="w-full flex flex-col-reverse" style={{ height: `${height}%` }}>
        {week.segments.map(({ tierId, count }) => (
          <span key={tierId} style={{ flex: count, background: TIER_TOKENS[tierId].c }} />
        ))}
      </div>
    </div>
  )
}

function buildWeeks(logs) {
  const byWeek = {}
  for (const log of logs) {
    const ws = weekStart(log.date)
    byWeek[ws] = byWeek[ws] || {}
    for (const [grade, c] of Object.entries((log.climbs || {}).boulder || {})) {
      const sends = (c.s || 0) + (c.f || 0)
      if (sends === 0) continue
      const tier = vGradeToTier(grade)
      if (!tier) continue
      byWeek[ws][tier] = (byWeek[ws][tier] || 0) + sends
    }
  }
  const today = new Date(); today.setHours(0,0,0,0)
  const weeks = []
  for (let i = 7; i >= 0; i--) {
    const d = new Date(today); d.setDate(today.getDate() - (((today.getDay()+6)%7) + i*7))
    const ws = d.toISOString().slice(0,10)
    const bag = byWeek[ws] || {}
    const segments = V_TIERS
      .filter(t => bag[t])
      .map(t => ({ tierId: t, count: bag[t] }))
    const label = `${d.getMonth() + 1}/${d.getDate()}`
    weeks.push({ label, segments, total: segments.reduce((n, x) => n + x.count, 0) })
  }
  return weeks
}

function weekStart(iso) {
  const d = new Date(iso + 'T00:00:00')
  const dow = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - dow)
  return d.toISOString().slice(0,10)
}
