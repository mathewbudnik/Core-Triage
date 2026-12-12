import { useEffect, useId } from 'react'
import { createPortal } from 'react-dom'
import { motion, useIsPresent } from 'framer-motion'
import { X } from '../../icons'
import { TRANSITIONS, TIMING } from '../../lib/motion'

const WIDTHS = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }

/**
 * The one dialog frame: a soft blurred scrim, a frosted glass card with a bold title, a
 * scrolling body, and an optional footer pinned to the bottom.
 *
 * Props:
 *   - title, subtitle: header text. `subtitle` may be a node.
 *   - onClose: when given, the X button, Escape, and a scrim click all call it.
 *     Leave it out for dialogs the user must answer (disclaimer, name prompt).
 *   - footer: node rendered below the body, outside the scroll area.
 *   - size: 'sm' | 'md' | 'lg'.
 *   - z: z-index class, for dialogs that open above other overlays.
 *
 * Rendered into document.body: a backdrop-filter on an ancestor (the sticky
 * header has one) would otherwise trap `position: fixed` inside it.
 */
export default function Modal({ title, subtitle, onClose, footer, size = 'md', z = 'z-[100]', children }) {
  const titleId = useId()
  // Kept mounted while its exit animation runs (long on a busy or throttled page);
  // stop taking clicks the moment the parent removes it.
  const isPresent = useIsPresent()

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  useEffect(() => {
    if (!onClose) return undefined
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (typeof document === 'undefined') return null
  return createPortal(
    // Top-anchored on mobile so the soft keyboard doesn't push the panel off-screen.
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={TIMING.instant}
      style={isPresent ? undefined : { pointerEvents: 'none' }}
      className={`fixed inset-0 ${z} flex items-start sm:items-center justify-center ct-scrim px-3 sm:px-4
                  pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),1rem)]`}
      onMouseDown={(e) => { if (onClose && e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        transition={TRANSITIONS.dialog_in}
        className={`w-full ${WIDTHS[size] || WIDTHS.md} max-h-[calc(100dvh-2rem)] flex flex-col
                    ct-glass-sheet rounded-3xl text-ink`}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-line">
          <div className="min-w-0">
            <h2 id={titleId} className="text-[21px] font-bold tracking-[-0.025em] leading-tight m-0">{title}</h2>
            {subtitle && <div className="ct-body-soft mt-1">{subtitle}</div>}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="shrink-0 -mr-1.5 p-1.5 rounded-full text-ink-muted hover:text-ink hover:bg-ink/5"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="px-5 sm:px-6 py-5 overflow-y-auto flex-1">{children}</div>

        {footer && <div className="px-5 sm:px-6 py-4 border-t border-line">{footer}</div>}
      </motion.div>
    </motion.div>,
    document.body,
  )
}
