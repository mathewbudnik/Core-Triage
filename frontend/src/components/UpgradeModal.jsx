import { useState } from 'react'
import { createCheckoutSession } from '../api'
import Modal from './ui/Modal'

const PLAN_META = {
  pro: {
    title: 'Keep your full access',
    price: '$7.99',
    cadence: 'a month, 14-day free trial',
    sub: 'New accounts get 14 days of everything. Subscribe to keep training plans, full rehab plans, and unlimited questions after the trial.',
    benefits: [
      'Full rehab plans, all three phases',
      'PDF injury reports to bring to your physio or doctor',
      'Unlimited saved sessions and history',
      'Unlimited questions to the assistant',
      'Training plans built for you',
    ],
    note: 'Cancel anytime from Settings.',
    switchLabel: 'Want 1:1 coaching instead? $89 a month',
  },
  coaching: {
    title: 'Coaching with me',
    price: '$89',
    cadence: 'a month, by application',
    sub: 'Send video of your project and I reply with beta, technique fixes, and a training plan built around your weak spots. I climb V13 outside, set at Momentum Houston, and have spent ten years working out what works.',
    benefits: [
      'Beta, technique fixes, and sequence ideas on your project videos',
      'Direct messages with me about load, rest, and coming back from an injury',
      'A training plan shaped around your project and weak spots',
      'The full app for the month',
    ],
    mailSubject: 'CoreTriage coaching application',
    mailBody: "Hi Mathew, I'd like to apply for 1:1 coaching. A bit about me:\n\n- Current project / goal:\n- Climbing background (grades, years, disciplines):\n- What you'd want help with (beta breakdown, training plan, injury, technique):\n- Link to a recent project video (optional but recommended):\n\n",
    cta: 'Apply for coaching',
    note: 'I read every application myself. Spots are limited.',
    switchLabel: 'Just want the app? $7.99 a month',
  },
}

function triggerToView(trigger) {
  return trigger === 'coaching' ? 'coaching' : 'pro'
}

export default function UpgradeModal({ onClose, trigger = 'feature', user, onSignInClick }) {
  const [activeView, setActiveView] = useState(triggerToView(trigger))
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [checkoutError, setCheckoutError] = useState(null)
  const meta = PLAN_META[activeView]
  const otherView = activeView === 'pro' ? 'coaching' : 'pro'

  const handleSubscribe = async () => {
    setCheckoutError(null)
    if (!user) {
      onSignInClick && onSignInClick()
      return
    }
    setCheckoutLoading(true)
    try {
      const { url } = await createCheckoutSession('pro')
      window.location.href = url
    } catch (err) {
      setCheckoutError(err.message)
      setCheckoutLoading(false)
    }
  }

  const primary = activeView === 'pro' ? (
    <button type="button" onClick={handleSubscribe} disabled={checkoutLoading} className="btn-primary w-full">
      {checkoutLoading ? 'Opening checkout' : user ? 'Subscribe for $7.99 a month' : 'Log in to subscribe'}
    </button>
  ) : (
    <a
      href={`mailto:mathewbudnik@gmail.com?subject=${encodeURIComponent(meta.mailSubject)}&body=${encodeURIComponent(meta.mailBody)}`}
      className="btn-primary w-full"
    >
      {meta.cta}
    </a>
  )

  return (
    <Modal
      title={meta.title}
      onClose={onClose}
      z="z-[110]"
      footer={
        <div className="space-y-2">
          {primary}
          {checkoutError && <p className="text-[14px] text-danger text-center">{checkoutError}</p>}
          <button type="button" onClick={onClose} className="btn-secondary w-full">Maybe later</button>
        </div>
      }
    >
      <p className="ct-tnum">
        <span className="font-serif text-[30px] font-semibold text-ink">{meta.price}</span>
        <span className="ct-body-soft"> {meta.cadence}</span>
      </p>
      <p className="ct-body-soft mt-2">{meta.sub}</p>

      <ul className="mt-5 border-t border-line">
        {meta.benefits.map((text) => (
          <li key={text} className="py-2 border-b border-line text-[14px] text-ink-soft">{text}</li>
        ))}
      </ul>

      <p className="ct-meta mt-4">{meta.note}</p>
      <button
        type="button"
        onClick={() => setActiveView(otherView)}
        className="mt-3 text-[14px] text-accent underline underline-offset-4 hover:text-accent-deep"
      >
        {meta.switchLabel}
      </button>
    </Modal>
  )
}
