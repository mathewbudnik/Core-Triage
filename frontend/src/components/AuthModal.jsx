import { useState, useCallback, useRef, memo } from 'react'
import { Link } from 'react-router-dom'
import { authLogin, authRegister, authDemo, setDisplayName } from '../api'
import Modal from './ui/Modal'

// Same validation rules as the server and DisplayNamePromptModal, kept in
// sync by convention.
const DISPLAY_NAME_RE = /^[A-Za-z0-9_-]{3,20}$/

const MODES = [
  { id: 'login', label: 'Log in' },
  { id: 'register', label: 'Create an account' },
]

function AuthModal({ onClose, onAuth, demoEnabled = false }) {
  const [mode, setMode] = useState('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Uncontrolled inputs: no state updates on each keystroke
  const emailRef       = useRef(null)
  const passwordRef    = useRef(null)
  const displayNameRef = useRef(null)

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const fn = mode === 'login' ? authLogin : authRegister
      const data = await fn({
        email:    emailRef.current.value,
        password: passwordRef.current.value,
      })
      // sessionStorage only: clears when the tab closes
      sessionStorage.setItem('ct_token', data.token)
      localStorage.removeItem('ct_token')

      // For new accounts, save the display name if one was typed. A failure
      // is non-fatal: the user gets the name prompt later instead.
      let userOut = data.user
      if (mode === 'register' && displayNameRef.current) {
        const name = (displayNameRef.current.value || '').trim()
        if (name) {
          try {
            const res = await setDisplayName(name)
            userOut = { ...userOut, display_name: res.display_name }
          } catch (_) {
            // They'll see the name prompt instead.
          }
        }
      }

      onAuth(data.token, userOut)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [mode, onAuth])

  const handleDemo = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await authDemo()
      sessionStorage.setItem('ct_token', data.token)
      localStorage.removeItem('ct_token')
      onAuth(data.token, data.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [onAuth])

  const switchMode = useCallback((m) => {
    setMode(m)
    setError(null)
    if (emailRef.current)       emailRef.current.value       = ''
    if (passwordRef.current)    passwordRef.current.value    = ''
    if (displayNameRef.current) displayNameRef.current.value = ''
  }, [])

  return (
    <Modal
      title={mode === 'login' ? 'Log in to CoreTriage' : 'Create an account'}
      subtitle="Your history is private and only visible to you."
      onClose={onClose}
      size="sm"
      z="z-[115]"
    >
      <div className="flex gap-5 border-b border-line -mt-1 mb-5" role="tablist">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => switchMode(m.id)}
            className={`pb-2.5 -mb-px border-b-2 text-[14px] transition-colors ${
              mode === m.id ? 'border-ink text-ink font-semibold' : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="auth-email" className="label">Email</label>
          <input
            id="auth-email"
            ref={emailRef}
            type="email"
            defaultValue=""
            className="input-base"
            placeholder="you@example.com"
            autoComplete="email"
            required
            autoFocus
          />
        </div>
        <div>
          <label htmlFor="auth-password" className="label">Password</label>
          <input
            id="auth-password"
            ref={passwordRef}
            type="password"
            defaultValue=""
            className="input-base"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
            minLength={8}
          />
          {mode === 'register' && (
            <p className="ct-meta mt-1">At least 8 characters, with at least one symbol.</p>
          )}
        </div>

        {mode === 'register' && (
          <div>
            <label htmlFor="auth-name" className="label">
              Display name <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <input
              id="auth-name"
              ref={displayNameRef}
              type="text"
              defaultValue=""
              className="input-base"
              placeholder="SnowyCrimper42"
              maxLength={20}
              pattern={DISPLAY_NAME_RE.source}
              title="3 to 20 characters: letters, digits, underscore, or dash."
            />
            <p className="ct-meta mt-1">Shown on the leaderboard. You can change it later.</p>
          </div>
        )}

        {error && (
          <p role="alert" className="pl-3 border-l-4 border-danger text-[14px] text-danger">{error}</p>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full h-11">
          {loading ? 'One moment' : mode === 'login' ? 'Log in' : 'Create account'}
        </button>

        {mode === 'login' && (
          <Link
            to="/forgot-password"
            onClick={onClose}
            className="inline-block text-[14px] text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Forgot your password?
          </Link>
        )}
      </form>

      {demoEnabled && (
        <div className="mt-6 pt-5 border-t border-line">
          <button type="button" onClick={handleDemo} disabled={loading} className="btn-secondary w-full h-11 disabled:opacity-50">
            Try the demo
          </button>
          <p className="ct-meta text-center mt-2">
            No signup. A sample climber with a month of training logged.
          </p>
        </div>
      )}
    </Modal>
  )
}

export default memo(AuthModal)
