/**
 * One selectable answer in the injury check. Square-cornered, and the chosen
 * answer goes solid ink, the same as the active nav item.
 *
 * Props:
 *   active:    boolean
 *   onClick:   () => void
 *   children:  label content
 *   ariaLabel: optional explicit aria-label (otherwise uses children text)
 */
export default function Chip({ active, onClick, children, ariaLabel }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={!!active}
      aria-label={ariaLabel}
      className={`text-[14px] font-medium px-3 py-1.5 rounded-md border transition-colors active:translate-y-px
                  ${active
                    ? 'bg-ink border-ink text-paper'
                    : 'bg-card border-line-strong text-ink hover:border-ink/50'}`}
    >
      {children}
    </button>
  )
}
