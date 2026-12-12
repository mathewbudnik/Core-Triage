import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronDown, LogOut, Pencil, Shield, Mail, Clock, Settings,
} from '../icons'
import { useNavigate } from 'react-router-dom'
import { getMe } from '../api'
import AvatarChip from './AvatarChip'
import AvatarPickerModal from './AvatarPickerModal'
import { TIMING } from '../lib/motion'
import { COLORS } from '../styles/tokens'

// Only the coach account gets a badge; everyone else is on the same free plan.
const COACH_BADGE = { bg: 'rgb(var(--ct-accent) / 0.18)', border: 'rgb(var(--ct-accent) / 0.40)', text: COLORS.accent, label: 'Coach' }

export default function AccountMenu({ user, onUserChange, onLogout, onToast }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return
    function handleClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    function handleKey(e) { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  async function refreshUser() {
    try {
      const me = await getMe()
      onUserChange?.(me)
    } catch {}
  }

  const tierBadge = user.is_coach ? COACH_BADGE : null
  const avatarName = user.display_name || user.email

  return (
    <div ref={wrapRef} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2 text-xs px-2 py-1 rounded-full border transition-colors ${
          open
            ? 'bg-accent-tint border-accent/40 text-ink'
            : 'bg-line border-line-strong text-ink-soft hover:text-ink hover:border-accent/30'
        }`}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <AvatarChip
          icon={user.avatar_icon}
          color={user.avatar_color}
          name={avatarName}
          size={26}
        />
        <span className="hidden sm:inline max-w-[120px] truncate font-medium">
          {user.display_name || user.email}
        </span>
        <ChevronDown size={12} className={`transition-transform duration-quick mr-1 ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={TIMING.quick}
            style={{ transformOrigin: 'top right' }}
            role="menu"
            className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-1rem)] ct-glass-sheet bg-card rounded-2xl z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3.5 border-b border-line bg-accent-tint">
              <div className="flex items-start gap-3">
                <button
                  onClick={() => { setPickerOpen(true); setOpen(false) }}
                  className="relative group flex-shrink-0"
                  aria-label="Edit avatar"
                >
                  <AvatarChip
                    icon={user.avatar_icon}
                    color={user.avatar_color}
                    name={avatarName}
                    size={44}
                  />
                  <span className="absolute inset-0 rounded-xl bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Pencil size={14} className="text-ink" />
                  </span>
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-sm font-bold text-ink truncate">
                      {user.display_name || 'No display name'}
                    </p>
                    {tierBadge && (
                      <span
                        className="text-[12px] font-bold px-1.5 py-0.5 rounded"
                        style={{ background: tierBadge.bg, color: tierBadge.text, border: `1px solid ${tierBadge.border}` }}
                      >
                        {tierBadge.label}
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-ink-muted truncate flex items-center gap-1 mt-0.5">
                    <Mail size={10} />
                    {user.email}
                  </p>
                </div>
              </div>
            </div>

            {/* Settings */}
            <div className="py-1 border-b border-line">
              <button
                onClick={() => { setOpen(false); navigate('/settings') }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent-tint transition-colors"
                role="menuitem"
              >
                <Settings size={14} className="text-ink-muted flex-shrink-0" />
                <span className="text-xs font-semibold text-ink flex-1">Settings</span>
                <span className="text-[12px] text-ink-muted">Profile, climbing, and data</span>
              </button>
            </div>

            {/* History — moved here from the top nav so the bottom nav can
                stay focused on the 5 primary climbing surfaces. */}
            <div className="py-1 border-b border-line">
              <button
                onClick={() => { setOpen(false); navigate('/history') }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent-tint transition-colors"
                role="menuitem"
              >
                <Clock size={14} className="text-ink-muted flex-shrink-0" />
                <span className="text-xs font-semibold text-ink flex-1">History</span>
                <span className="text-[12px] text-ink-muted">Your past sessions</span>
              </button>
            </div>

            {/* Coach badge row (read-only — for coaches only) */}
            {user.is_coach && (
              <div className="px-4 py-2 border-b border-line flex items-center gap-2 bg-accent-tint">
                <Shield size={12} className="text-accent" />
                <span className="text-[13px] font-semibold text-accent">Coach access</span>
              </div>
            )}

            {/* Log out */}
            <div className="py-1">
              <button
                onClick={() => { setOpen(false); onLogout() }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-red-500/10 text-red-400 transition-colors"
                role="menuitem"
              >
                <LogOut size={14} className="flex-shrink-0" />
                <span className="text-xs font-semibold">Log out</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {pickerOpen && (
        <AvatarPickerModal
          user={user}
          onClose={() => setPickerOpen(false)}
          onUserChange={onUserChange}
          onToast={onToast}
        />
      )}
    </div>
  )
}
