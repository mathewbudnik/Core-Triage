import { memo } from 'react'
import { ANATOMY_VIEWBOX, FRONT_REGIONS, BACK_REGIONS } from '../data/anatomyRegions'
import { partOf } from '../data/exerciseRegions'

const REST = '#d5cfc7'
const REST_STROKE = '#9b958d'
const ON = '#2f7d5b'
const ON_STROKE = '#1f5a40'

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
