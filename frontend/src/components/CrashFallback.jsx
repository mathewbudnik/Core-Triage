import { AlertOctagon, RefreshCw, MessageSquare } from '../icons'
import * as Sentry from '@sentry/react'
import Surface from './ui/Surface'

/**
 * Rendered by Sentry.ErrorBoundary when a React render-time error escapes.
 * Sentry has already captured the exception by the time we get here — eventId
 * lets us tie the user's optional bug-report description to the same event.
 */
export default function CrashFallback({ error, resetError, eventId }) {
  const errorMessage = error?.message || String(error || 'Unknown error')

  const handleReport = () => {
    if (eventId) {
      Sentry.showReportDialog({ eventId })
    } else {
      // No eventId means Sentry isn't initialised (no DSN). Fall back to
      // mailto so the user still has a way to tell us what broke.
      window.location.href = `mailto:mathewbudnik@gmail.com?subject=${encodeURIComponent('CoreTriage crash')}&body=${encodeURIComponent(errorMessage)}`
    }
  }

  return (
    <div className="min-h-screen bg-card flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
      </div>

      <Surface tier="default" padding="xl" rounded="rounded-2xl" className="relative max-w-md w-full space-y-5 shadow-xl">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-accent/10 border border-accent/25 flex items-center justify-center">
            <AlertOctagon size={26} className="text-accent-deep" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-ink">Something broke</h1>
            <p className="text-sm text-ink-soft mt-1.5 leading-relaxed">
              CoreTriage hit an unexpected error and couldn't recover. Reloading
              usually clears it. If it keeps happening, send us a quick note.
            </p>
          </div>
        </div>

        <details className="bg-paper border border-line rounded-lg px-3 py-2 text-left">
          <summary className="text-[13px] text-ink-muted cursor-pointer select-none">
            Technical detail
          </summary>
          <p className="text-[13px] text-ink-muted mt-2 break-all font-mono leading-relaxed">
            {errorMessage}
          </p>
        </details>

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            onClick={resetError}
            className="bg-accent text-on-primary flex-1 flex items-center justify-center gap-2 text-sm px-4 py-2.5 rounded-lg font-semibold hover:bg-accent/90 transition-colors"
          >
            <RefreshCw size={14} />
            Try again
          </button>
          <button
            onClick={handleReport}
            className="bg-line text-ink border border-line-strong flex-1 flex items-center justify-center gap-2 text-sm px-4 py-2.5 rounded-lg font-semibold hover:bg-line-strong transition-colors"
          >
            <MessageSquare size={14} />
            Report this crash
          </button>
        </div>
      </Surface>
    </div>
  )
}
