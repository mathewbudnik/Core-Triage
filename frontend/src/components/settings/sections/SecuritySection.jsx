import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SettingsSection from '../SettingsSection'
import SettingsRow from '../SettingsRow'
import { resendVerification } from '../../../api'

export default function SecuritySection({ user, onToast }) {
  const navigate = useNavigate()
  const [resendBusy, setResendBusy] = useState(false)

  async function handleResend() {
    if (resendBusy) return
    setResendBusy(true)
    try {
      await resendVerification()
      onToast?.({ kind: 'success', message: 'Verification email sent.' })
    } catch (err) {
      onToast?.({ kind: 'error', message: err.message || 'Could not resend verification.' })
    } finally {
      setResendBusy(false)
    }
  }

  function changePassword() {
    const email = encodeURIComponent(user?.email || '')
    navigate(`/forgot-password?email=${email}`)
  }

  return (
    <SettingsSection id="security" title="Security" sub="Password and email verification.">
      <SettingsRow
        title="Email"
        sub={user?.email_verified ? `${user?.email}, verified` : `${user?.email}, not verified yet`}
        action={user?.email_verified ? null : (
          <button type="button" onClick={handleResend} disabled={resendBusy} className="btn-secondary disabled:opacity-50">
            {resendBusy ? 'Sending' : 'Resend link'}
          </button>
        )}
      />
      <SettingsRow
        title="Password"
        sub="I'll email you a link to set a new one."
        action={
          <button type="button" onClick={changePassword} className="btn-secondary">
            Change password
          </button>
        }
      />
    </SettingsSection>
  )
}
