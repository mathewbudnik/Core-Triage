import { Download } from '../../icons'

// Haptic helper — silent no-op if vibration API unavailable.
function submitHaptic() {
  try { navigator.vibrate?.([10, 30, 10]) } catch (_) { /* no-op */ }
}

/**
 * Bottom action row of the diagnosis: the primary button (omitted when
 * primaryLabel is empty, as on severe where the red flag card owns it) and a
 * save/download button.
 *
 * Props:
 *   primaryLabel: string | undefined
 *   onPrimary:    () => void
 *   onOverflow:   () => void
 */
export default function TriageActionsBar({ primaryLabel, onPrimary, onOverflow }) {
  return (
    <div className="flex gap-2 items-center">
      {primaryLabel && (
        <button
          type="button"
          onClick={() => { submitHaptic(); onPrimary?.() }}
          className="btn-primary flex-1 h-12"
        >
          {primaryLabel}
        </button>
      )}
      <button
        type="button"
        onClick={onOverflow}
        className="btn-secondary w-12 h-12 !px-0"
        aria-label="Save or download"
      >
        <Download size={16} strokeWidth={2.2} />
      </button>
    </div>
  )
}
