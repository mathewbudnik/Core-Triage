import { useState } from 'react'
import { setDisplayName } from '../api'
import Modal from './ui/Modal'

const RULES_RE = /^[A-Za-z0-9_-]{3,20}$/

/**
 * Prompt for accounts without a display_name yet (accounts made before the
 * leaderboard). Can't be dismissed: the user has to pick one.
 *
 * Props:
 *   - onDone(name): called with the saved display name once the server
 *     accepts it. The caller refreshes user state.
 */
export default function DisplayNamePromptModal({ onDone }) {
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  // Shown under the input while typing. The server may still reject a name
  // (profanity, already taken).
  const localError = (() => {
    if (!name) return null
    if (name.length < 3) return 'Too short. Use at least 3 characters.'
    if (name.length > 20) return 'Too long. Use 20 characters or fewer.'
    if (!RULES_RE.test(name)) return 'Use only letters, digits, underscore, or dash.'
    return null
  })()

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitting) return
    if (localError || !name) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await setDisplayName(name)
      onDone && onDone(res.display_name)
    } catch (err) {
      setError(err.message || 'Could not save that display name.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title="Pick a display name"
      subtitle="Other climbers see this on the leaderboard. You can change it later in Settings."
      size="sm"
      z="z-[120]"
    >
      <form onSubmit={handleSubmit}>
        <label htmlFor="display-name" className="label">Display name</label>
        <input
          id="display-name"
          type="text"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 24))}
          placeholder="SnowyCrimper42"
          className="input-base"
          disabled={submitting}
          maxLength={24}
        />
        <p className="ct-meta mt-1.5">3 to 20 characters: letters, digits, underscore, or dash</p>

        {(localError || error) && (
          <p className="text-[14px] text-danger mt-3">{localError || error}</p>
        )}

        <button
          type="submit"
          disabled={submitting || !!localError || !name}
          className="btn-primary w-full mt-5"
        >
          {submitting ? 'Saving' : 'Save and continue'}
        </button>
      </form>
    </Modal>
  )
}
