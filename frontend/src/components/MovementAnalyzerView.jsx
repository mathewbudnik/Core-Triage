import { ArrowLeft } from 'lucide-react'
import MovementAnalyzer from './MovementAnalyzer'

/**
 * Wraps MovementAnalyzer with the same header-bar style as the other
 * Coach views (CoachChatView, AIChatView, CoachInboxView) so the back-
 * to-picker affordance sits in a consistent place.
 */
export default function MovementAnalyzerView({ onBack }) {
  return (
    <div className="h-full flex flex-col">
      <div className="border-b border-line px-4 md:px-6 py-3 flex items-center gap-3 bg-paper">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-[13px] font-medium text-ink-soft hover:text-ink transition-colors"
          aria-label="Back to picker"
        >
          <ArrowLeft size={13} />
          Back
        </button>
        <span className="text-[15px] font-semibold text-ink">Analyze a clip</span>
      </div>
      <div className="flex-1 min-h-0">
        <MovementAnalyzer />
      </div>
    </div>
  )
}
