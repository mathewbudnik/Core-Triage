import { Clock, Mail, MessageCircle } from '../../icons'
import Photo from '../ui/Photo'
import CardLabel from '../ui/CardLabel'

const BUTTON = {
  coach: { label: 'Open inbox', Icon: MessageCircle },
  subscriber: { label: 'Open chat', Icon: MessageCircle },
  other: { label: 'Get in touch', Icon: Mail },
}

/** The 1:1 coaching offer: coach photo under a dark scrim, with the offer on top. */
export default function CoachingCard({ role = 'other', onClick }) {
  const { label, Icon } = BUTTON[role] || BUTTON.other
  return (
    <div className="relative isolate flex min-h-[320px] flex-col justify-between overflow-hidden rounded-xl border border-line">
      <Photo name="coach" className="!absolute inset-0 -z-20 !aspect-auto h-full w-full rounded-none" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/70 via-80% to-black/20" />
      <div className="p-4">
        <span className="ct-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-ink">
          <Clock size={14} className="text-primary" aria-hidden="true" />
          Replies within two days
        </span>
      </div>
      <div className="p-5">
        <CardLabel color="rgb(var(--ct-primary))">Work with me 1:1</CardLabel>
        <h2 className="mt-2 text-[22px] font-bold leading-tight text-ink">
          Send me your project. I'll write back with what I'd try.
        </h2>
        <p className="mt-2 text-[14px] text-ink">
          I've climbed for nearly a decade, up to V13 outside, and I set routes for a living.
        </p>
        <button type="button" onClick={onClick} className="btn-primary mt-4 inline-flex items-center gap-2">
          <Icon size={16} aria-hidden="true" />
          {label}
        </button>
      </div>
    </div>
  )
}
