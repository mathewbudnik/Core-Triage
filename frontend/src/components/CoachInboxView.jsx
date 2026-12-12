import { ArrowLeft, Inbox } from '../icons'
import CoachInbox from './CoachInbox'

/**
 * Wraps CoachInbox (admin only) with the consistent header bar so Budnik
 * has the same "← Back" affordance to flip to the picker (and from there
 * into AI / Coach views).
 */
export default function CoachInboxView({ onBack }) {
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
        <h1 className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
          <Inbox size={14} className="text-primary" aria-hidden="true" />
          Coach inbox
        </h1>
      </div>
      <div className="flex-1 min-h-0">
        <CoachInbox />
      </div>
    </div>
  )
}
