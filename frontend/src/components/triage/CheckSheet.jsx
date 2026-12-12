import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, useIsPresent } from 'framer-motion'
import CheckPanel from './CheckPanel'
import { SPRING, TIMING, useReducedTransition } from '../../lib/motion'

// Resolved once so the panel inside never sees a new parent component type.
const MotionDiv = motion.div

/**
 * The step panel as a glass bottom sheet, for viewports below lg. The parent
 * mounts it inside AnimatePresence only while it is open. Closing (X, scrim
 * tap, Esc) calls onClose; the answers live in the parent, so nothing is lost.
 * The close X lives in the panel's top row. Focus moves into the sheet on
 * open and back to whatever opened it on close.
 */
export default function CheckSheet({ onClose, ...panelProps }) {
  const fade = useReducedTransition(TIMING.quick)
  const slide = useReducedTransition(SPRING.sheet)
  const dialogRef = useRef(null)
  // Kept mounted while its exit animation runs (long on a busy or throttled page);
  // stop taking clicks the moment the parent removes it.
  const isPresent = useIsPresent()

  useEffect(() => {
    const opener = document.activeElement
    dialogRef.current?.querySelector('button')?.focus()
    return () => {
      if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus()
    }
  }, [])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  // Portaled so a transformed ancestor (the route transition) can't trap the fixed sheet.
  return createPortal(
    <MotionDiv
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={fade}
      style={isPresent ? undefined : { pointerEvents: 'none' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-0 z-[150] flex items-end justify-center ct-scrim"
    >
      <MotionDiv
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={slide}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Injury check"
        className="relative w-full max-h-[90dvh] overflow-y-auto ct-glass-sheet border-b-0 rounded-t-3xl px-5 pt-5 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <CheckPanel {...panelProps} inSheet onClose={onClose} />
      </MotionDiv>
    </MotionDiv>,
    document.body,
  )
}
