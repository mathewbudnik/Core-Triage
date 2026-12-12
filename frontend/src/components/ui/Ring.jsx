import { motion } from 'framer-motion'
import { COLORS } from '../../styles/tokens'
import { TIMING, useReducedTransition } from '../../lib/motion'

/**
 * Progress ring that draws from empty to `pct` (0-100). Children sit centred
 * inside. No glow; a 0 ring hides its round cap so no stray dot shows.
 */
export default function Ring({ size, stroke, pct, color, track = COLORS.line, delay = 0, 'aria-label': ariaLabel, children }) {
  const transition = useReducedTransition({ ...TIMING.ring, delay })
  const r = (size - stroke) / 2
  const common = { cx: size / 2, cy: size / 2, r, fill: 'none', strokeWidth: stroke }
  return (
    <div role="img" aria-label={ariaLabel} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 overflow-visible" aria-hidden="true">
        <circle {...common} stroke={track} />
        <motion.circle
          {...common}
          data-testid="ring-progress"
          stroke={color}
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: pct / 100, opacity: pct > 0 ? 1 : 0 }}
          transition={transition}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}
