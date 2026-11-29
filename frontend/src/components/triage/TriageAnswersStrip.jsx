/**
 * The answers the result is based on, as one ruled line with an Edit link.
 *
 * Props:
 *   answers: Array<{ label: string, value: string, tone?: string }>
 *   onEdit:  () => void
 */
export default function TriageAnswersStrip({ answers = [], onEdit }) {
  if (answers.length === 0) return null

  return (
    <section className="mb-8 py-3 border-y border-line-strong flex items-start justify-between gap-4">
      <dl className="flex flex-wrap gap-x-6 gap-y-1">
        {answers.map((a) => (
          <div key={a.label} className="flex items-baseline gap-1.5">
            <dt className="text-[13px] text-ink-muted">{a.label}</dt>
            <dd className="text-[14px] font-semibold" style={a.tone ? { color: a.tone } : undefined}>{a.value}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        onClick={onEdit}
        className="text-[14px] font-medium text-accent underline underline-offset-4 shrink-0"
      >
        Edit answers
      </button>
    </section>
  )
}
