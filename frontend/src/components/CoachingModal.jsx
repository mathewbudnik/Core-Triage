import { useState } from 'react'
import Modal from './ui/Modal'
import { sendCoachingInquiry } from '../api'

const BENEFITS = [
  'Beta, technique fixes, and sequence ideas on your project videos',
  'Direct messages with me about load, rest, and coming back from an injury',
  'A training plan shaped around your project and weak spots',
]

const COACH_EMAIL = 'mathewbudnik@gmail.com'

/** 1:1 coaching. The note goes straight to my inbox and I reply by email. */
export default function CoachingModal({ onClose, user = null }) {
  const [name, setName] = useState(user?.display_name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [message, setMessage] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | sent | failed
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      await sendCoachingInquiry({ name, email, message, honeypot })
      setStatus('sent')
    } catch (err) {
      setStatus('failed')
      setError(err.message)
    }
  }

  if (status === 'sent') {
    return (
      <Modal
        title="Sent"
        onClose={onClose}
        z="z-[110]"
        footer={<button type="button" onClick={onClose} className="btn-primary w-full">Done</button>}
      >
        <p className="ct-body">
          Thanks, {name.split(' ')[0]}. I read every note myself and I&apos;ll reply to {email} within a couple of days.
        </p>
      </Modal>
    )
  }

  return (
    <Modal
      title="Coaching with me"
      onClose={onClose}
      z="z-[110]"
      footer={
        <div className="space-y-2">
          <button type="submit" form="coaching-form" disabled={status === 'sending'} className="btn-primary w-full">
            {status === 'sending' ? 'Sending' : 'Send to Mathew'}
          </button>
          <button type="button" onClick={onClose} className="btn-secondary w-full">Maybe later</button>
        </div>
      }
    >
      <p className="ct-body-soft">
        Hey, I&apos;m Mathew. I&apos;ve been climbing for nearly a decade, I&apos;ve climbed up to V13 outside, and I set routes for a living, so I spend a lot of my time thinking about why a move isn&apos;t going. I&apos;d love to help with yours.
      </p>

      <ul className="mt-4 border-t border-line">
        {BENEFITS.map((text) => (
          <li key={text} className="py-2 border-b border-line text-[14px] text-ink-soft">{text}</li>
        ))}
      </ul>

      <p className="ct-body-soft mt-4">
        Tell me where you are and what you want help with. We&apos;ll work out the details, price included, by email.
      </p>

      <form id="coaching-form" onSubmit={submit} className="mt-4 space-y-3">
        <div>
          <label htmlFor="coach-name" className="label">Name</label>
          <input id="coach-name" className="input-base" required maxLength={80} autoComplete="name"
            value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="coach-email" className="label">Email</label>
          <input id="coach-email" type="email" className="input-base" required maxLength={254} autoComplete="email"
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="coach-message" className="label">About you</label>
          <textarea id="coach-message" className="input-base min-h-[120px]" required maxLength={3000}
            placeholder="Your project or goal, your grades and how long you've climbed, and what you want help with. A video link helps."
            value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
        <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden"
          value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
        {status === 'failed' && (
          <p role="alert" className="text-[14px] text-danger">
            {error || "Your note didn't send."} You can also email me at{' '}
            <a href={`mailto:${COACH_EMAIL}`} className="underline underline-offset-4">{COACH_EMAIL}</a>.
          </p>
        )}
      </form>
    </Modal>
  )
}
