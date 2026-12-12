import { memo, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from '../icons'
import { ANATOMY_VIEWBOX, FRONT_REGIONS, BACK_REGIONS } from '../data/anatomyRegions'
import { SPRING, TIMING } from '../lib/motion'
import { COLORS as TOKENS } from '../styles/tokens'

// Triage areas. A tapped region (see data/anatomyRegions.js) feeds one of these.
const ZONES = {
  'Neck':       'Checked as a neck and upper trap problem.',
  'Shoulder':   'Checked as a shoulder joint and rotator cuff problem.',
  'Elbow':      'Checked as an elbow and biceps problem.',
  'Wrist':      'Checked as a forearm and wrist problem.',
  'Finger':     'Checked as a finger and hand problem, pulleys included.',
  'Chest':      'Checked as a chest, rib, and pec problem.',
  'Abs':        'Checked as an abs and core problem.',
  'Lower Back': 'Checked as a lower back and SI joint problem.',
  'Hip':        'Checked as a hip, hip flexor, and groin problem.',
  'Knee':       'Checked as a knee problem.',
  'Ankle':      'Checked as an ankle and foot problem.',
  'Upper Back': 'Checked as an upper back and shoulder blade problem.',
  'Triceps':    'Checked as a triceps and back-of-elbow problem.',
  'Lats':       'Checked as a lat problem.',
  'Glutes':     'Checked as a glute and deep hip problem.',
  'Hamstrings': 'Checked as a hamstring problem.',
  'Calves':     'Checked as a calf, Achilles, and shin problem.',
}

const VIEWS = { front: FRONT_REGIONS, back: BACK_REGIONS }

const COLORS = {
  rest:        TOKENS.line,
  restStroke:  TOKENS.faint,
  hover:       'rgb(var(--ct-primary) / 0.38)',
  hoverStroke: TOKENS.primary,
  on:          TOKENS.primary,
  onStroke:    TOKENS.primary,
}

function BodyDiagram({ selected, onSelect }) {
  const [view, setView] = useState('front')
  const [hoveredId, setHoveredId] = useState(null)
  // The region (not the zone) the user tapped, so the sheet can name it.
  const [pending, setPending] = useState(null)

  // On touch-only devices mouseenter makes iOS Safari treat the first tap as
  // a hover, so only hover-capable devices get hover handlers.
  const [isHoverDevice] = useState(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover)').matches
  )

  const regions = VIEWS[view]
  const hovered = regions.find((r) => r.id === hoveredId)

  useEffect(() => {
    if (!pending) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') setPending(null) }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [pending])

  const open = (region) => {
    setPending(region)
    setHoveredId(null)
  }

  const confirm = () => {
    if (!pending?.zone) return
    const zone = pending.zone
    setPending(null)
    onSelect(zone === selected ? null : zone)
  }

  const colorsFor = (region) => {
    const isOn = (pending && pending.id === region.id) || (!pending && region.zone && region.zone === selected)
    if (isOn) return [COLORS.on, COLORS.onStroke]
    if (region.id === hoveredId) return [COLORS.hover, COLORS.hoverStroke]
    return [COLORS.rest, COLORS.restStroke]
  }

  const selectedLabel = selected
    ? (regions.find((r) => r.zone === selected)?.label ?? selected)
    : null

  return (
    <div className="flex flex-col items-center w-full">
      <div className="inline-flex rounded-full bg-ink/[0.06] p-[3px]" role="group" aria-label="Body view">
        {['front', 'back'].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => { setView(v); setHoveredId(null) }}
            aria-pressed={view === v}
            className={`px-5 py-1.5 text-[14px] font-medium rounded-full transition-[background-color,color,box-shadow] duration-quick ${
              view === v ? 'bg-tile text-ink font-semibold' : 'text-ink-soft hover:text-ink'
            }`}
          >
            {v === 'front' ? 'Front' : 'Back'}
          </button>
        ))}
      </div>

      <svg
        viewBox={ANATOMY_VIEWBOX}
        className="mt-4 w-full max-w-[300px] h-auto select-none"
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
              data-region={region.id}
              style={{ cursor: 'pointer', touchAction: 'manipulation', outline: 'none' }}
              className="focus-visible:[&>polygon]:stroke-accent"
              {...(isHoverDevice ? { onMouseEnter: () => setHoveredId(region.id) } : {})}
              onClick={() => open(region)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  open(region)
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
                  style={{ transition: 'fill 160ms cubic-bezier(0.22, 1, 0.36, 1), stroke 160ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              ))}
            </g>
          )
        })}
      </svg>

      <p className="mt-3 min-h-[22px] text-[14px] text-center">
        {hovered ? (
          <span className="text-accent-deep font-medium">{hovered.label}</span>
        ) : selectedLabel ? (
          <span className="text-ink">Selected: {selectedLabel}</span>
        ) : (
          <span className="text-ink-muted">Tap where it hurts.</span>
        )}
      </p>

      {/* Portaled so the wizard's transformed ancestor doesn't trap the fixed sheet. */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {pending && (
            <motion.div
              key="sheet-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TIMING.quick}
              onClick={(e) => { if (e.target === e.currentTarget) setPending(null) }}
              className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center ct-scrim"
            >
              <motion.div
                key="sheet-panel"
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={SPRING.sheet}
                role="dialog"
                aria-modal="true"
                aria-labelledby="body-sheet-title"
                className="relative w-full sm:max-w-sm ct-glass-sheet border-b-0 sm:border-b rounded-t-3xl sm:rounded-3xl px-6 pt-5 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:p-7 space-y-5 select-text"
              >
                <button
                  type="button"
                  onClick={() => setPending(null)}
                  aria-label="Close"
                  className="absolute top-3 right-3 w-10 h-10 rounded-full bg-paper border border-line flex items-center justify-center text-ink-soft hover:text-ink transition-colors"
                  style={{ touchAction: 'manipulation' }}
                >
                  <X size={18} />
                </button>

                <div className="text-center space-y-1.5">
                  <p className="text-[13px] text-ink-muted">You picked</p>
                  <h3 id="body-sheet-title" className="text-[34px] font-bold text-ink leading-tight">
                    {pending.label}
                  </h3>
                  <p className="text-sm text-ink-soft">
                    {pending.zone
                      ? ZONES[pending.zone]
                      : "CoreTriage doesn't cover head injuries. After a blow to the head, especially with a headache, confusion, or vomiting, see a doctor today."}
                  </p>
                </div>

                <div className="space-y-2">
                  {pending.zone && (
                    <button type="button" onClick={confirm} autoFocus className="btn-primary w-full text-base py-3">
                      Continue
                    </button>
                  )}
                  <button type="button" onClick={() => setPending(null)} className="btn-secondary w-full text-sm">
                    Pick a different area
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  )
}

export default memo(BodyDiagram)
