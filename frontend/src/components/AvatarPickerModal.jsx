import { useState } from 'react'
import { Check } from 'lucide-react'
import { setAvatar as apiSetAvatar, getMe } from '../api'
import { AVATAR_PRESETS, AVATAR_COLORS, resolveAvatar } from '../data/avatars'
import AvatarChip from './AvatarChip'
import Modal from './ui/Modal'

/**
 * Picker for the user's avatar shape and optional color. Previews the chip
 * at the top so users see what others will see on the leaderboard.
 *
 * Props:
 *   - user:         current user object (for fallback name + initial values)
 *   - onClose:      called to dismiss
 *   - onUserChange: called with the refreshed /me payload after save
 *   - onToast:      pass-through for the App-level toast strip
 */
export default function AvatarPickerModal({ user, onClose, onUserChange, onToast }) {
  const [icon, setIcon]   = useState(user?.avatar_icon  ?? null)
  const [color, setColor] = useState(user?.avatar_color ?? null)
  const [saving, setSaving] = useState(false)

  const dirty = (icon ?? null) !== (user?.avatar_icon ?? null)
              || (color ?? null) !== (user?.avatar_color ?? null)

  async function handleSave() {
    if (!dirty || saving) return
    // Optimistic update: apply the new avatar to the user object + close
    // the modal immediately. Background sync runs after; on failure we
    // revert the user object and re-open the modal so the user can retry.
    const previous = { avatar_icon: user?.avatar_icon, avatar_color: user?.avatar_color }
    onUserChange?.({ ...user, avatar_icon: icon, avatar_color: color })
    onClose?.()
    setSaving(true)
    try {
      await apiSetAvatar({ icon, color })
      // Refresh in the background to pick up any normalization. Non-blocking.
      getMe().then((me) => onUserChange?.(me)).catch(() => {})
    } catch (err) {
      // Revert + notify. The modal is already closed; toast carries the
      // failure so the user knows the avatar didn't actually save.
      onUserChange?.({ ...user, avatar_icon: previous.avatar_icon, avatar_color: previous.avatar_color })
      onToast?.({ kind: 'error', message: err.message || 'Could not save avatar.' })
    } finally {
      setSaving(false)
    }
  }

  function handleClear() {
    setIcon(null)
    setColor(null)
  }

  const previewName = user?.display_name || user?.email || '?'

  return (
    <Modal
      title="Your avatar"
      subtitle="Shown next to your name on the leaderboard."
      onClose={onClose}
      z="z-[120]"
      footer={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClear}
            disabled={saving || (!icon && !color)}
            className="text-[14px] text-ink-muted underline underline-offset-4 hover:text-ink disabled:opacity-40 disabled:no-underline"
          >
            Reset
          </button>
          <div className="flex-1" />
          <button type="button" onClick={onClose} disabled={saving} className="btn-secondary">Cancel</button>
          <button type="button" onClick={handleSave} disabled={saving || !dirty} className="btn-primary">
            {saving ? 'Saving' : 'Save'}
          </button>
        </div>
      }
    >
      {/* Keyed on (icon, color) so each change re-mounts the chip; fixes a
          stale render after rapid cycling. */}
      <div className="flex items-center gap-4 pb-5 border-b border-line">
        <AvatarChip
          key={`preview-${icon || 'none'}-${color || 'none'}`}
          icon={icon}
          color={color}
          name={previewName}
          size={64}
        />
        <p className="ct-body-soft">This is how other climbers will see you.</p>
      </div>

      <p className="text-[14px] font-semibold text-ink mt-5 mb-2">Shape</p>
      <div className="grid grid-cols-4 gap-3 p-0.5">
        {AVATAR_PRESETS.map((preset) => {
          const selected = icon === preset.key
          const styled = resolveAvatar(preset.key, color)
          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => setIcon(preset.key)}
              className={`relative aspect-square rounded-md flex items-center justify-center ${
                selected ? 'ring-2 ring-ink ring-offset-2 ring-offset-card' : 'hover:opacity-90'
              }`}
              style={{ background: styled.bg, border: `1px solid ${styled.border}` }}
              title={preset.label}
              aria-label={preset.label}
              aria-pressed={selected}
            >
              <styled.Icon size={32} color={styled.iconColor} strokeWidth={2.25} />
              {selected && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-ink flex items-center justify-center">
                  <Check size={10} className="text-paper" strokeWidth={3} />
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-between mt-6 mb-2">
        <p className="text-[14px] font-semibold text-ink">Color</p>
        {color && (
          <button
            type="button"
            onClick={() => setColor(null)}
            className="text-[13px] text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Use the shape&apos;s color
          </button>
        )}
      </div>
      <div className="grid grid-cols-6 gap-2.5 p-0.5">
        {AVATAR_COLORS.map((swatch) => {
          const selected = color === swatch.key
          return (
            <button
              key={swatch.key}
              type="button"
              onClick={() => setColor(swatch.key)}
              className={`relative aspect-square rounded-md ${
                selected ? 'ring-2 ring-ink ring-offset-2 ring-offset-card' : 'hover:opacity-90'
              }`}
              style={{ background: swatch.bg, border: `1px solid ${swatch.border}` }}
              aria-label={`${swatch.key} color`}
              aria-pressed={selected}
              title={swatch.key}
            >
              {selected && (
                <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-ink flex items-center justify-center">
                  <Check size={8} className="text-paper" strokeWidth={3} />
                </span>
              )}
            </button>
          )
        })}
      </div>
      <p className="ct-meta mt-2">Leave it unset to use the shape&apos;s own color.</p>
    </Modal>
  )
}
