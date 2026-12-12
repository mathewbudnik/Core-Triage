function Stat({ label, value, unit }) {
  return (
    <div className="py-3 pr-4">
      <dt className="text-[13px] text-ink-muted">{label}</dt>
      <dd className="mt-1 text-[28px] font-semibold tracking-[-0.02em] leading-none text-ink ct-tnum">
        {value}
        {unit && <span className="ml-1 font-sans text-[13px] text-ink-muted">{unit}</span>}
      </dd>
    </div>
  )
}

/** Session counts for this week and the last 30 days, plus hours. */
export default function StatsStrip({ stats }) {
  const week = stats?.this_week
  const month = stats?.this_month
  const unit = (n) => (n === 1 ? 'session' : 'sessions')
  return (
    <div className="card px-5">
      <dl className="grid grid-cols-3">
        <Stat label="This week" value={week?.sessions ?? 0} unit={unit(week?.sessions ?? 0)} />
        <Stat label="Last 30 days" value={month?.sessions ?? 0} unit={unit(month?.sessions ?? 0)} />
        <Stat label="Hours, 30 days" value={month?.hours ?? 0} />
      </dl>
    </div>
  )
}
