import { useState } from 'react'
import SettingsSection from '../SettingsSection'
import { deleteAccount } from '../../../api'

export default function DangerZoneSection({ onDeleted, onToast }) {
  const [expanded, setExpanded] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function onConfirm(e) {
    e.preventDefault()
    if (!confirm('Delete your account and all data? This cannot be undone.')) return
    setBusy(true)
    setError(null)
    try {
      await deleteAccount(password)
      sessionStorage.removeItem('ct_token')
      localStorage.removeItem('ct_token')
      onDeleted?.()
      window.location.assign('/')
    } catch (err) {
      setError(err.message || 'Could not delete account.')
      onToast?.({ kind: 'error', message: err.message || 'Could not delete account.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingsSection id="danger" title="Delete account" tone="danger">
      <p className="ct-body-soft max-w-lg">
        Removes your account and every injury check, training log, session, and profile detail. This cannot be undone.
      </p>

      {!expanded ? (
        <button type="button" onClick={() => setExpanded(true)} className="btn-danger mt-4">
          Delete my account
        </button>
      ) : (
        <form onSubmit={onConfirm} className="mt-4 flex items-center gap-2 flex-wrap">
          <label htmlFor="delete-password" className="sr-only">Password</label>
          <input
            id="delete-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className="input-base w-56"
          />
          <button type="submit" disabled={busy} className="px-4 py-2 rounded-md bg-danger text-cream text-sm font-semibold disabled:opacity-50">
            {busy ? 'Deleting' : 'Delete permanently'}
          </button>
          <button type="button" onClick={() => { setExpanded(false); setPassword(''); setError(null) }} className="btn-secondary">
            Cancel
          </button>
        </form>
      )}

      {error && <p className="mt-3 text-[14px] text-danger">{error}</p>}
    </SettingsSection>
  )
}
