import Modal from './ui/Modal'

const BENEFITS = [
  'Beta, technique fixes, and sequence ideas on your project videos',
  'Direct messages with me about load, rest, and coming back from an injury',
  'A training plan shaped around your project and weak spots',
]

const MAIL_SUBJECT = 'CoreTriage coaching application'
const MAIL_BODY = "Hi Mathew, I'd like to apply for 1:1 coaching. A bit about me:\n\n- Current project / goal:\n- Climbing background (grades, years, disciplines):\n- What you'd want help with (beta breakdown, training plan, injury, technique):\n- Link to a recent project video (optional but recommended):\n\n"

/** 1:1 coaching pitch. Applying opens an email to me; the app itself is free. */
export default function CoachingModal({ onClose }) {
  return (
    <Modal
      title="Coaching with me"
      onClose={onClose}
      z="z-[110]"
      footer={
        <div className="space-y-2">
          <a
            href={`mailto:mathewbudnik@gmail.com?subject=${encodeURIComponent(MAIL_SUBJECT)}&body=${encodeURIComponent(MAIL_BODY)}`}
            className="btn-primary w-full"
          >
            Apply for coaching
          </a>
          <button type="button" onClick={onClose} className="btn-secondary w-full">Maybe later</button>
        </div>
      }
    >
      <p className="ct-tnum">
        <span className="font-serif text-[30px] font-semibold text-ink">$89</span>
        <span className="ct-body-soft"> a month, by application</span>
      </p>
      <p className="ct-body-soft mt-2">
        Send video of your project and I reply with beta, technique fixes, and a training plan built around your weak spots. I climb V13 outside, set at Momentum Houston, and have spent ten years working out what works.
      </p>

      <ul className="mt-5 border-t border-line">
        {BENEFITS.map((text) => (
          <li key={text} className="py-2 border-b border-line text-[14px] text-ink-soft">{text}</li>
        ))}
      </ul>

      <p className="ct-meta mt-4">I read every application myself. Spots are limited. The app stays free either way.</p>
    </Modal>
  )
}
