import { useEffect, useState } from 'react'
import Pentagon from '../identity/Pentagon'
import { identityPhrase } from '../../lib/identity'
import { getMeState } from '../../api'

/**
 * Sidebar identity row: a small pentagon, the climber's name, and their
 * hardest send (the app's one rank). Signed out, it shows a resting
 * pentagon and a short prompt.
 */
export default function SpecimenCard({ user }) {
  const [me, setMe] = useState(null)

  useEffect(() => {
    if (!user) { setMe(null); return }
    let cancelled = false
    getMeState()
      .then((s) => { if (!cancelled) setMe(s) })
      .catch(() => { if (!cancelled) setMe(null) })
    return () => { cancelled = true }
  }, [user])

  const name = user?.display_name || user?.name || 'Climber'
  const { title } = identityPhrase(me?.pentagon)

  return (
    <div className="flex items-center gap-3 px-1.5 py-3 mb-3 border-y border-line">
      <div className="shrink-0">
        <Pentagon axes={me?.pentagon} mini size={44} animate={false} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-[14px] font-semibold text-ink truncate">{user ? name : 'Not logged in'}</span>
          {me?.apex_grade && <span className="font-serif text-[15px] font-semibold text-accent ct-tnum">{me.apex_grade}</span>}
        </div>
        <div className="text-[12px] text-ink-muted truncate">{user ? title : 'Log in to track your climbing'}</div>
      </div>
    </div>
  )
}
