import { memo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import Segmented from './ui/Segmented'
import { ANATOMY_VIEWBOX, FRONT_REGIONS, BACK_REGIONS } from '../data/anatomyRegions'
import { TIMING, useReducedTransition } from '../lib/motion'
import { COLORS as TOKENS } from '../styles/tokens'

const VIEWS = { front: FRONT_REGIONS, back: BACK_REGIONS }
const VIEW_OPTIONS = [{ value: 'front', label: 'Front' }, { value: 'back', label: 'Back' }]

const COLORS = {
  rest:        TOKENS.line,
  restStroke:  TOKENS.faint,
  hover:       'rgb(var(--ct-accent) / 0.3)',
  hoverStroke: TOKENS.accent,
  on:          TOKENS.accent,
  onStroke:    TOKENS.accent,
}

function BodyDiagram({ pickedZone, onPick, svgClassName = '' }) {
  const [view, setView] = useState('front')
  const [hoveredId, setHoveredId] = useState(null)
  const turn = useReducedTransition(TIMING.standard)
  const reduce = useReducedMotion()

  // On touch-only devices mouseenter makes iOS Safari treat the first tap as
  // a hover, so only hover-capable devices get hover handlers.
  const [isHoverDevice] = useState(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover)').matches
  )

  const regions = VIEWS[view]
  const hovered = regions.find((r) => r.id === hoveredId)

  const pick = (region) => {
    setHoveredId(null)
    onPick({ id: region.id, label: region.label, zone: region.zone || null })
  }

  const colorsFor = (region) => {
    if (region.zone && region.zone === pickedZone) return [COLORS.on, COLORS.onStroke]
    if (region.id === hoveredId) return [COLORS.hover, COLORS.hoverStroke]
    return [COLORS.rest, COLORS.restStroke]
  }

  return (
    <div className="flex flex-col items-center w-full">
      <Segmented
        id="body-view"
        value={view}
        options={VIEW_OPTIONS}
        onChange={(v) => { setView(v); setHoveredId(null) }}
      />

      <motion.div
        key={view}
        initial={{ opacity: 0, scaleX: 0.92 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={turn}
        className="mt-4 w-full max-w-[300px]"
      >
        <svg
          viewBox={ANATOMY_VIEWBOX}
          className={`w-full h-auto select-none ${svgClassName}`}
          role="group"
          aria-label={`Body, ${view} view. Choose where it hurts.`}
          onMouseLeave={() => setHoveredId(null)}
        >
          {regions.map((region) => {
            const [fill, stroke] = colorsFor(region)
            const name = `Select ${region.label}`
            return (
              <g
                key={region.id}
                role="button"
                tabIndex={0}
                aria-label={name}
                {...(region.zone ? { 'aria-pressed': region.zone === pickedZone } : {})}
                data-region={region.id}
                style={{ cursor: 'pointer', touchAction: 'manipulation', outline: 'none' }}
                className="focus-visible:[&>polygon]:stroke-ink focus-visible:[&>polygon]:[stroke-width:2.5]"
                {...(isHoverDevice ? { onMouseEnter: () => setHoveredId(region.id) } : {})}
                onClick={() => pick(region)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    pick(region)
                  }
                }}
              >
                <title>{region.label}</title>
                {region.points.map((pts, i) => (
                  <polygon
                    key={i}
                    points={pts}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                    style={reduce ? undefined : { transition: 'fill 160ms cubic-bezier(0.22, 1, 0.36, 1), stroke 160ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  />
                ))}
              </g>
            )
          })}
        </svg>
      </motion.div>

      {/* Only hover-capable devices ever fill it, so touch skips the spacer. */}
      {isHoverDevice && (
        <p className="mt-3 min-h-[22px] text-[14px] text-center text-orange font-medium">
          {hovered?.label}
        </p>
      )}
    </div>
  )
}

export default memo(BodyDiagram)
