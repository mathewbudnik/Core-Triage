import { useState } from 'react'
import SettingsSection from '../SettingsSection'
import SettingsRow from '../SettingsRow'
import { setLeaderboardPrivate } from '../../../api'

export default function PrivacySection({ user, onUserChange, onToast }) {
  // user.leaderboard_private = true means HIDDEN. The switch reads "Show me on
  // the leaderboard", which is the inverse, so map carefully.
  const visible = !user?.leaderboard_private
  const [saving, setSaving] = useState(false)

  async function toggle() {
    if (saving) return
    const nextVisible = !visible
    const prev = user
    onUserChange?.({ ...user, leaderboard_private: !nextVisible })
    setSaving(true)
    try {
      await setLeaderboardPrivate(!nextVisible)
    } catch (err) {
      onUserChange?.(prev)
      onToast?.({ kind: 'error', message: err.message || 'Could not save leaderboard preference.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingsSection id="privacy" title="Visibility" sub="What other climbers can see.">
      <SettingsRow
        title="Show me on the leaderboard"
        sub="When this is off your sessions still count toward group averages. Only your name is hidden."
        action={
          <button
            type="button"
            role="switch"
            aria-checked={visible}
            aria-label="Show me on the leaderboard"
            onClick={toggle}
            disabled={saving}
            className={
              'relative w-11 h-6 rounded-full border transition-colors disabled:opacity-50 ' +
              (visible ? 'bg-primary border-transparent' : 'bg-line-strong border-muted/60')
            }
          >
            <span
              className={
                'absolute top-0.5 w-5 h-5 rounded-full bg-text transition-[left] ' +
                (visible ? 'left-[20px]' : 'left-0.5')
              }
            />
          </button>
        }
      />
    </SettingsSection>
  )
}
