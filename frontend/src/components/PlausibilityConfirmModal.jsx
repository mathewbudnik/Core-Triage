import { useState } from 'react'
import Modal from './ui/Modal'

/**
 * Shown before saving a log with a grade well above the user's hardest send.
 * It adds friction, not a gate: every confirm path goes through, but spelling
 * out the jump makes casual fabrication less tempting.
 *
 * Two levels:
 *   - 'soft':   plain confirm. Logged grade > hardest + 2 tiers.
 *   - 'strong': confirm plus a short required note. At +4 tiers.
 *
 * Props:
 *   level:        'soft' | 'strong'
 *   newGrade:     string ('V12', '5.13a', etc.)
 *   hardestGrade: string | null, the user's previous hardest send (same discipline)
 *   onConfirm:    (note?: string) => void
 *   onEdit:       () => void, dismiss and let the user edit the grade
 */
export default function PlausibilityConfirmModal({
  level, newGrade, hardestGrade, onConfirm, onEdit,
}) {
  const [note, setNote] = useState('')
  const needsNote = level === 'strong'
  const noteValid = !needsNote || note.trim().length >= 10
  const remaining = Math.max(0, 10 - note.trim().length)

  return (
    <Modal
      title="Confirm this send?"
      size="sm"
      z="z-[150]"
      onClose={onEdit}
      footer={
        <div className="flex gap-2">
          <button type="button" onClick={onEdit} className="btn-secondary flex-1">Edit grade</button>
          <button
            type="button"
            onClick={() => noteValid && onConfirm(needsNote ? note.trim() : undefined)}
            disabled={!noteValid}
            className="btn-primary flex-1"
          >
            Confirm send
          </button>
        </div>
      }
    >
      <p className="ct-body">
        <strong className="font-semibold">{newGrade}</strong> is well above your previous
        hardest{hardestGrade ? <> (<strong className="font-semibold">{hardestGrade}</strong>)</> : null}. Check the
        grade before it goes on your record.
        {needsNote && ' Add a short note about the send to log it.'}
      </p>

      {needsNote && (
        <div className="mt-4">
          <label htmlFor="send-note" className="label">About this send</label>
          <textarea
            id="send-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Flashed it on an outdoor day at Bishop"
            rows={2}
            maxLength={300}
            className="input-base resize-none"
          />
          <p className="ct-meta mt-1">
            {remaining > 0 ? `${remaining} more character${remaining === 1 ? '' : 's'}` : 'Looks good'}
          </p>
        </div>
      )}
    </Modal>
  )
}
