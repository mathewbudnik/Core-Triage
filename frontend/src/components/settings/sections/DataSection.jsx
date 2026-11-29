import SettingsSection from '../SettingsSection'
import SettingsRow from '../SettingsRow'

const SUPPORT_EMAIL = 'mathewbudnik@gmail.com'

export default function DataSection({ user }) {
  const subject = encodeURIComponent(`Data export request for ${user?.email || ''}`)
  const body = encodeURIComponent(
    `Hi Mathew,\n\n` +
    `Please send me a copy of the data on my account (${user?.email || ''}): ` +
    `sessions, training logs, and profile.\n\nThanks`
  )
  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`

  return (
    <SettingsSection id="data" title="Your data" sub="Get a copy of what CoreTriage stores about you.">
      <SettingsRow
        title="Request a data export"
        sub="I'll email you your sessions, training logs, and profile within 30 days."
        action={<a href={mailto} className="btn-secondary">Email a request</a>}
      />
    </SettingsSection>
  )
}
