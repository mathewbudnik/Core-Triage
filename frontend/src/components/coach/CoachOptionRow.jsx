import { forwardRef } from 'react'
import { ChevronRight } from '../../icons'

const ICON_TONE = {
  green: 'bg-primary/15 text-primary',
  orange: 'bg-orange/15 text-orange',
  muted: 'bg-tile text-ink-soft',
}
const TAG_TONE = {
  green: 'bg-primary/15 text-primary',
  orange: 'bg-orange/15 text-orange',
  muted: 'bg-tile text-ink-muted',
}

/** A tappable row on the Coach page: icon tile, title with a small tag, one line of body. */
const CoachOptionRow = forwardRef(function CoachOptionRow({ icon: Icon, iconTone = 'muted', title, tag, tagTone = 'muted', body, onClick }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      className="card flex w-full items-center gap-3.5 p-4 text-left transition-colors hover:bg-tile/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ICON_TONE[iconTone]}`}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-[15px] font-semibold text-ink">{title}</span>
          {tag && (
            <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${TAG_TONE[tagTone]}`}>{tag}</span>
          )}
        </span>
        <span className="mt-0.5 block text-[13px] text-ink-soft">{body}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-ink-muted" aria-hidden="true" />
    </button>
  )
})

export default CoachOptionRow
