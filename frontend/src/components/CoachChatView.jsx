import { ArrowLeft } from '../icons'
import CoachChat from './CoachChat'

/**
 * Wraps CoachChat with the same header-bar style as the other Coach
 * sub-views so the Back link sits in a consistent place.
 */
export default function CoachChatView({ user, onLoginClick, onBack }) {
  return (
    <div className="h-full flex flex-col">
      <div className="border-b border-line px-4 md:px-6 py-3 flex items-center gap-3 bg-tile">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-[13px] font-medium text-ink-soft hover:text-ink transition-colors"
          aria-label="Back to the coach page"
        >
          <ArrowLeft size={13} />
          Back
        </button>
        <h1 className="text-[15px] font-semibold text-ink">1:1 coaching</h1>
      </div>
      <div className="flex-1 min-h-0">
        <CoachChat user={user} onLoginClick={onLoginClick} />
      </div>
    </div>
  )
}
