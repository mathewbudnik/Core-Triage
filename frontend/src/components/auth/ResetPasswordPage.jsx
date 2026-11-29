import { useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import AuthShell from './AuthShell'
import { resetPassword } from '../../api'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  // Token-missing branch -----------------------------------------------------
  if (!token) {
    return (
      <AuthShell
        title="Invalid reset link"
        subtitle="This link is missing a token. Request a new one."
        helper={
          <Link to="/forgot-password" className="text-accent font-semibold border-b border-transparent hover:border-accent">
            Request a new link
          </Link>
        }
      >
        <div />
      </AuthShell>
    )
  }

  async function onSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await resetPassword(token, password)
      navigate('/login?reset=success', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title={
        <>
          Set a new{' '}
          password
        </>
      }
      subtitle="At least 8 characters, with a number and a symbol."
      helper={
        <span>
          Back to <Link to="/" className="text-accent font-semibold border-b border-transparent hover:border-accent">sign in</Link>
        </span>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="rp-pw" className="block text-[12px] font-bold text-ink-muted mb-2">
            New password
          </label>
          <input
            id="rp-pw"
            type="password"
            required
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full bg-paper border border-line-strong rounded-xl px-3.5 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent/50 focus:bg-cream focus:outline-none focus:ring-[3px] focus:ring-accent/15 transition-colors"
          />
        </div>

        {error && (
          <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="btn-primary w-full py-3 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {busy ? 'Updating…' : (
            'Set new password'
          )}
        </button>
      </form>
    </AuthShell>
  )
}
