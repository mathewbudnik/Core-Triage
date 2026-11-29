/**
 * A finished step, collapsed to one row: what was asked and what you
 * answered, with an Edit link.
 *
 * Props:
 *   label:     the step's name ("Onset", "Mechanism")
 *   value:     the chosen answer
 *   valueTone: optional colour for the answer (e.g. pain severity)
 *   onEdit:    () => void
 */
export default function TriageSummaryPill({ label, value, valueTone, onEdit }) {
  return (
    <button
      type="button"
      onClick={onEdit}
      className="w-full grid grid-cols-[120px,1fr,auto] items-baseline gap-3 py-3 border-t border-line-strong text-left group"
      aria-label={`Edit ${label}, currently ${value}`}
    >
      <span className="text-[13px] text-ink-muted">{label}</span>
      <span className="text-[15px] font-semibold text-ink truncate" style={valueTone ? { color: valueTone } : undefined}>
        {value}
      </span>
      <span className="text-[13px] font-medium text-accent group-hover:underline underline-offset-4">Edit</span>
    </button>
  )
}
