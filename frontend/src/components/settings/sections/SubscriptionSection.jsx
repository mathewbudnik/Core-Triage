import { useState } from 'react'
import SettingsSection from '../SettingsSection'
import { openBillingPortal } from '../../../api'

const TRIAL_DAYS = 14

const INCLUDED = [
  'Unlimited answers from the assistant',
  'Training plans built around your profile',
  'Rehab phases 2 and 3',
  'The clip analyzer',
]

export default function SubscriptionSection({ user, onUpgradeClick, onToast }) {
  const [billingBusy, setBillingBusy] = useState(false)
  const sub = user?.subscription_state || {}
  const state = sub.state
  const daysRemaining = sub.days_remaining
  const daysUsed = daysRemaining != null ? Math.max(0, TRIAL_DAYS - daysRemaining) : null
  const fillPct = daysUsed != null ? Math.min(100, Math.round((daysUsed / TRIAL_DAYS) * 100)) : 0

  const isPaid = state === 'active' || state === 'coaching'
  const planName = state === 'active' ? 'Pro'
                  : state === 'coaching' ? 'Coaching'
                  : state === 'trial' ? 'Free trial'
                  : state === 'expired' ? 'Trial ended'
                  : 'Free'

  const planLine = state === 'trial' && daysRemaining != null
    ? `${daysRemaining} day${daysRemaining === 1 ? '' : 's'} left in your trial.`
    : state === 'expired'
      ? 'Your trial has ended. Phase 1 rehab and the injury check stay free.'
      : isPaid
        ? (sub.product_name || 'Subscribed.')
        : 'The injury check and phase 1 rehab are free.'

  async function manage() {
    if (billingBusy) return
    setBillingBusy(true)
    try {
      const { url } = await openBillingPortal()
      window.location.href = url
    } catch (err) {
      onToast?.({ kind: 'error', message: err.message || 'Could not open billing portal.' })
      setBillingBusy(false)
    }
  }

  return (
    <SettingsSection id="subscription" title="Plan" sub="Your subscription and billing.">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="font-serif text-[24px] font-semibold leading-tight text-ink">{planName}</p>
          <p className="ct-body-soft mt-1">{planLine}</p>
        </div>
        {isPaid ? (
          <button type="button" onClick={manage} disabled={billingBusy} className="btn-secondary disabled:opacity-50">
            {billingBusy ? 'Opening billing' : 'Manage subscription'}
          </button>
        ) : (
          <button type="button" onClick={onUpgradeClick} className="btn-primary">
            Upgrade to Pro
          </button>
        )}
      </div>

      {state === 'trial' && daysRemaining != null && (
        <div className="mt-5 max-w-md">
          <div className="h-1.5 rounded-full overflow-hidden bg-ink/[0.12]">
            <div className="h-full bg-accent transition-[width]" style={{ width: `${fillPct}%` }} />
          </div>
          <p className="ct-meta mt-2 ct-tnum">{daysUsed} of {TRIAL_DAYS} days used</p>
        </div>
      )}

      <div className="mt-6">
        <p className="text-[14px] font-semibold text-ink">{isPaid || state === 'trial' ? 'Included' : 'Pro includes'}</p>
        <ul className="mt-1 border-t border-line">
          {INCLUDED.map((line) => (
            <li key={line} className="py-2 border-b border-line text-[14px] text-ink-soft">{line}</li>
          ))}
        </ul>
      </div>
    </SettingsSection>
  )
}
