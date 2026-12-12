import { useState } from 'react'
import { Check, Loader2, RotateCcw, XCircle } from '../icons'
import { deleteSession } from '../api'
import { forgetLastTriageSessionId } from '../lib/lastTriage'
import { COLORS } from '../styles/tokens'

/**
 * Slim confirmation banner shown on the Recover diagnosis screen letting the
 * user know their session was saved to History — with an Undo affordance for
 * the user who didn't actually want to keep this triage on their record.
 *
 * Auto-save still runs silently in TriageTab on submit; this is the explicit
 * "we saved it; here's how to take it back" transparency layer.
 *
 * Props:
 *   - sessionId: the DB row id returned from POST /api/sessions. Required —
 *     banner renders nothing if absent (anonymous users / failed save).
 */
export default function SavedToHistoryBanner({ sessionId }) {
  // Local state machine:
  //   'saved'   — initial confirmation, Undo button live
  //   'undoing' — deleteSession request in flight
  //   'undone'  — deletion confirmed; banner shows "Removed from history"
  //   'error'   — deletion failed; banner shows error + retry
  //   'hidden'  — user dismissed
  const [state, setState] = useState(sessionId ? 'saved' : 'hidden')
  const [error, setError] = useState(null)

  if (!sessionId || state === 'hidden') return null

  async function handleUndo() {
    if (state !== 'saved') return
    setState('undoing')
    setError(null)
    try {
      await deleteSession(sessionId)
      forgetLastTriageSessionId()
      setState('undone')
    } catch (err) {
      setError(err?.message || 'Could not remove from history.')
      setState('error')
    }
  }

  const tone =
    state === 'error' ? 'rose' :
    state === 'undone' ? 'muted' :
                         'teal'
  const styles = {
    teal:  { border: 'rgb(var(--ct-primary) / 0.35)', bg: 'rgb(var(--ct-primary) / 0.12)', icon: COLORS.primary },
    muted: { border: 'rgb(var(--ct-muted) / 0.30)',   bg: 'rgb(var(--ct-muted) / 0.10)',   icon: COLORS.muted },
    rose:  { border: 'rgb(var(--ct-danger) / 0.40)',  bg: 'rgb(var(--ct-danger) / 0.10)',  icon: COLORS.danger },
  }[tone]

  return (
    <div
      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs bg-card border-line"
      style={{ borderColor: styles.border, background: styles.bg }}
    >
      <div className="flex items-center gap-2 min-w-0">
        {state === 'undoing' ? (
          <Loader2 size={13} className="animate-spin shrink-0" style={{ color: styles.icon }} />
        ) : state === 'error' ? (
          <XCircle size={13} className="shrink-0" style={{ color: styles.icon }} />
        ) : (
          <Check size={13} className="shrink-0" style={{ color: styles.icon }} strokeWidth={2.6} />
        )}
        <span className="truncate text-ink-soft">
          {state === 'saved'   && 'Saved to your history.'}
          {state === 'undoing' && 'Removing from history…'}
          {state === 'undone'  && 'Removed from history.'}
          {state === 'error'   && (error || 'Could not remove from history.')}
        </span>
      </div>

      {state === 'saved' && (
        <button
          type="button"
          onClick={handleUndo}
          className="flex items-center gap-1 text-[13px] font-bold whitespace-nowrap text-ink-soft hover:text-ink px-2 py-0.5 rounded"
        >
          <RotateCcw size={10} strokeWidth={2.4} />
          Undo
        </button>
      )}
      {state === 'error' && (
        <button
          type="button"
          onClick={handleUndo}
          className="text-[13px] font-bold whitespace-nowrap text-accent2 hover:text-ink"
        >
          Try again
        </button>
      )}
      {(state === 'undone') && (
        <button
          type="button"
          onClick={() => setState('hidden')}
          className="text-[13px] font-bold whitespace-nowrap text-ink-soft hover:text-ink"
          aria-label="Dismiss"
        >
          Dismiss
        </button>
      )}
    </div>
  )
}
