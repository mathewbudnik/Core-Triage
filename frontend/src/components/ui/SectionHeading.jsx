/**
 * The heading that sits on a ruled page section. Replaces the small caps
 * eyebrow + boxed card pattern: a serif title, an optional line of context,
 * and an optional action on the right.
 */
export default function SectionHeading({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 mb-4 ${className}`}>
      <div className="min-w-0">
        <h2 className="font-serif text-[21px] font-semibold tracking-[-0.015em] leading-tight text-ink">{title}</h2>
        {subtitle && <p className="ct-body-soft mt-1">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
