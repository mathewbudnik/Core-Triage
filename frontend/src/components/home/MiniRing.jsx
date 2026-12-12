import Ring from '../ui/Ring'

/**
 * A small ring on a tile: `inside` sits in the ring, the label and value
 * beside it. The ring's accessible name says what it measures. The value
 * wraps rather than truncates; `small` drops its size for longer text.
 */
export default function MiniRing({ pct, color, inside, label, value, small = false, 'aria-label': ariaLabel, delay = 0 }) {
  return (
    <div className="ct-surface-flat flex items-center gap-3 p-3 min-w-0">
      <Ring size={52} stroke={5} pct={pct} color={color} delay={delay} aria-label={ariaLabel}>
        <span className="text-[12px] font-bold text-ink leading-none ct-tnum">{inside}</span>
      </Ring>
      <div className="min-w-0" aria-hidden="true">
        <p className="ct-label">{label}</p>
        <p className={`${small ? 'text-[14px] leading-tight' : 'text-[17px]'} font-bold text-ink mt-0.5 ct-tnum`}>{value}</p>
      </div>
    </div>
  )
}
