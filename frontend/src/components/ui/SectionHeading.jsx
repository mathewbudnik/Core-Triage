/**
 * The heading at the top of a page section card: a bold title, an optional
 * line of context, and an optional action on the right.
 */
export default function SectionHeading({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 mb-4 ${className}`}>
      <div className="min-w-0">
        <h2 className="text-[20px] font-bold tracking-[-0.025em] leading-tight text-ink">{title}</h2>
        {subtitle && <p className="ct-body-soft mt-1">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
