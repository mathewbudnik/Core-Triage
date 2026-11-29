import { Loader2, Download } from 'lucide-react'

// Haptic helper — silent no-op if vibration API unavailable.
function submitHaptic() {
  try { navigator.vibrate?.([10, 30, 10]) } catch (_) { /* no-op */ }
}

/**
 * Sticky bottom action bar. Two presentations:
 *   - Form state:      single primary CTA (Get my guidance / Tell us a bit more)
 *   - Diagnosis state: primary + ghost overflow button (save/PDF)
 *
 * Severe diagnosis: primaryTone === 'coral' tints the primary button red.
 *
 * Props:
 *   primaryLabel:  string
 *   primaryTone:   'teal' | 'coral'        — drives bg color
 *   enabled:       boolean                  — disabled state for form pre-submit
 *   loading:       boolean                  — spinner inside the button
 *   onPrimary:     () => void
 *   showOverflow:  boolean                  — true on diagnosis state
 *   onOverflow:    () => void
 *   error:         string | null            — inline error above the bar
 */
const PRIMARY_BG = {
  teal:  'bg-accent text-cream hover:bg-accent-deep',
  coral: 'bg-danger text-cream',
}

export default function TriageActionsBar({
  primaryLabel,
  primaryTone = 'teal',
  enabled = true,
  loading = false,
  onPrimary,
  showOverflow = false,
  onOverflow,
  error,
}) {
  return (
    <>
      {error && (
        <div className="px-1 mb-2 text-danger text-[14px]">
          <span>{error}</span>
        </div>
      )}
      {/* Sits above the fixed mobile BottomNav; flush to the bottom on desktop. */}
      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-0 left-0 right-0 -mx-4 px-4
                      pt-3 pb-3
                      bg-paper border-t border-line-strong
                      flex gap-2 z-20">
        <button
          type="button"
          onClick={() => { if (enabled && !loading) { submitHaptic(); onPrimary?.() } }}
          disabled={!enabled || loading}
          className={`flex-1 flex items-center justify-center gap-2
                      h-12 px-5 rounded-md text-[15px] font-semibold transition-colors
                      ${enabled && !loading
                        ? PRIMARY_BG[primaryTone] || PRIMARY_BG.teal
                        : 'bg-ink/[0.06] text-ink-muted cursor-not-allowed'}`}
        >
          {loading ? (
            <><Loader2 size={16} className="animate-spin" /> Checking your answers</>
          ) : (
            primaryLabel
          )}
        </button>

        {showOverflow && (
          <button
            type="button"
            onClick={onOverflow}
            className="w-12 h-12 rounded-md flex items-center justify-center
                       border border-line-strong text-ink hover:border-ink transition-colors"
            aria-label="Save or download"
          >
            <Download size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>
    </>
  )
}
