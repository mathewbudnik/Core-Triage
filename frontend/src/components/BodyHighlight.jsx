import { memo } from 'react'
import { ANATOMY_VIEWBOX, FRONT_REGIONS, BACK_REGIONS } from '../data/anatomyRegions'
import { partOf } from '../data/exerciseRegions'
import { COLORS } from '../styles/tokens'

const REST = COLORS.line
const REST_STROKE = COLORS.faint
const ON = COLORS.primary
const ON_STROKE = COLORS.primary

function Figure({ regions, parts, label }) {
  return (
    <svg viewBox={ANATOMY_VIEWBOX} className="h-full w-auto" role="img" aria-label={label}>
      {regions.map((r) => {
        const on = parts.has(partOf(r.id))
        return r.points.map((pts, i) => (
          <polygon
            key={`${r.id}-${i}`}
            points={pts}
            fill={on ? ON : REST}
            stroke={on ? ON_STROKE : REST_STROKE}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        ))
      })}
    </svg>
  )
}

/**
 * Small front and back body figures with the worked areas in accent blue.
 * Both views always show, so every exercise card reads the same way.
 *
 * Props:
 *   parts: Set of side-agnostic region ids (see data/exerciseRegions.js)
 *   className: sizing, e.g. "h-28"
 */
function BodyHighlight({ parts, className = 'h-28' }) {
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <Figure regions={FRONT_REGIONS} parts={parts} label="Front of the body, worked areas highlighted" />
      <Figure regions={BACK_REGIONS} parts={parts} label="Back of the body, worked areas highlighted" />
    </div>
  )
}

export default memo(BodyHighlight)
