import CardLabel from '../ui/CardLabel'

/**
 * The answers the result is based on, with Edit answers and New check.
 *
 * Props:
 *   answers: Array<{ label: string, value: string, tone?: string }>
 *   onEdit:     () => void
 *   onNewCheck: () => void
 */
export default function TriageAnswersStrip({ answers = [], onEdit, onNewCheck }) {
  if (answers.length === 0) return null

  return (
    <>
      <CardLabel as="h2">Your answers</CardLabel>
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5">
        {answers.map((a) => (
          <div key={a.label} className="flex items-baseline gap-1.5">
            <dt className="text-[13px] text-ink-muted">{a.label}</dt>
            <dd className="text-[14px] font-semibold" style={a.tone ? { color: a.tone } : undefined}>{a.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex items-center gap-2">
        <button type="button" onClick={onEdit} className="btn-secondary">Edit answers</button>
        {onNewCheck && (
          <button type="button" onClick={onNewCheck} className="px-4 py-2 rounded-full text-sm font-medium text-ink-soft hover:text-ink transition-colors">New check</button>
        )}
      </div>
    </>
  )
}
