import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { TrendingUp, LogIn, Loader2, Dumbbell } from '../icons'
import { getProfile, getMe, getPyramid } from '../api'
import GradePyramidCard from './GradePyramidCard'
import Photo from './ui/Photo'
import ProgressTrendGraph from './ProgressTrendGraph'
import ClimberShape from './progress/ClimberShape'
import DisplayNamePromptModal from './DisplayNamePromptModal'

function EmptyState({ icon: Icon, photo, title, body, action }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-8 py-16 space-y-5">
      {photo ? <Photo name={photo} shape="square" className="w-32" /> : <Icon size={28} className="text-accent" />}
      <div>
        <p className="text-[21px] font-bold text-ink">{title}</p>
        <p className="ct-body-soft mt-1 max-w-xs">{body}</p>
      </div>
      {action}
    </div>
  )
}

export default function ProgressTab({ user, onUserChange, onLoginClick }) {
  const navigate = useNavigate()
  const [state, setState] = useState('loading')
  const [error, setError] = useState(null)
  const [displayName, setDisplayName] = useState(user?.display_name ?? null)
  const [refreshKey, setRefreshKey] = useState(0)
  useEffect(() => {
    const bump = () => setRefreshKey((k) => k + 1)
    window.addEventListener('ct:session-logged', bump)
    return () => window.removeEventListener('ct:session-logged', bump)
  }, [])
  const [pyramid, setPyramid] = useState(null)
  // ClimberShape mounts once the first load settles and then stays put, so a
  // refresh doesn't refetch it or replay its animation.
  const [settled, setSettled] = useState(false)

  useEffect(() => { setDisplayName(user?.display_name ?? null) }, [user?.display_name])

  const load = useCallback(async () => {
    if (!user) { setState('no-auth'); return }
    // A background refresh keeps the data on screen; only a first load, or a
    // retry from an empty or error state, shows the spinner.
    setState((s) => (s === 'ready' ? s : 'loading')); setError(null)
    try {
      const p = await getProfile().catch((err) => {
        if (err.message?.includes('404') || err.message?.includes('not set')) return null
        throw err
      })
      if (!p) { setState('no-profile'); return }
      if (!displayName) { setState('needs-name'); return }
      const pyr = await getPyramid({ window: 'month' }).catch(() => null)
      setPyramid(pyr)
      setState('ready')
    } catch (err) {
      // A failed background refresh keeps the data already shown.
      setError(err.message); setState((s) => (s === 'ready' ? s : 'error'))
    }
  }, [user, displayName])

  useEffect(() => { load() }, [load, refreshKey])
  useEffect(() => { if (state !== 'loading') setSettled(true) }, [state])

  if (state === 'no-auth') {
    return (
      <EmptyState icon={TrendingUp} photo="empty-tape" title="Log in to see your progress"
        body="Your hardest sends, grade pyramid, and weekly volume, built from the sessions you log."
        action={<button onClick={onLoginClick} className="btn-primary flex items-center gap-2"><LogIn size={15}/>Log in or create account</button>} />
    )
  }

  let body
  if (state === 'loading') {
    body = <div className="flex items-center justify-center py-24"><Loader2 size={24} className="text-accent animate-spin"/></div>
  } else if (state === 'no-profile') {
    body = (
      <EmptyState icon={Dumbbell} photo="empty-shoes" title="Set up your climbing profile first"
        body="Add your experience level in Train. Your progress shows up here after that."
        action={<button onClick={() => navigate('/train')} className="btn-primary flex items-center gap-2"><Dumbbell size={15}/>Go to Train</button>} />
    )
  } else if (state === 'error') {
    body = (
      <EmptyState icon={TrendingUp} title="Progress didn't load" body={error||'Check your connection and try again.'}
        action={<button onClick={load} className="btn-secondary">Retry</button>} />
    )
  } else if (state === 'needs-name') {
    body = (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <DisplayNamePromptModal onDone={async (name) => {
          // Update local state immediately so this render advances past the
          // 'needs-name' gate. Then refresh the user object from /me and
          // lift it up so App.jsx's `user` carries the new display_name —
          // without this, navigating away and back re-seeds null into the
          // local displayName state via the user-prop sync effect, and the
          // modal pops again.
          setDisplayName(name)
          try {
            const fresh = await getMe()
            if (fresh) onUserChange?.(fresh)
          } catch {}
          setState('ready')
        }} />
      </div>
    )
  } else {
    const boulder = pyramid?.boulder
    const route = pyramid?.route
    const hardest = boulder?.hardest_send || null
    const atHardest = hardest ? (boulder?.grades?.find((g) => g.grade === hardest)?.s || 0) : 0
    const monthSends = (boulder?.grades || []).reduce((n, g) => n + (g.s || 0), 0)
      + (route?.grades || []).reduce((n, g) => n + (g.s || 0), 0)

    body = (
      <div className="px-4 md:px-8 pb-6 md:pb-10 max-w-5xl mx-auto text-ink">
        <section className="mt-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-[13px] text-ink-muted">Hardest boulder, last 30 days</p>
            <p className="font-bold text-[72px] md:text-[96px] leading-[0.9] tracking-[-0.04em] ct-tnum"
               style={{ fontVariationSettings: "'opsz' 144" }}>
              {hardest || 'None yet'}
            </p>
            <p className="ct-body-soft mt-3">
              {hardest
                ? `${atHardest} ${hardest} send${atHardest === 1 ? '' : 's'} and ${monthSends} sends in total this month${route?.hardest_send ? `. Hardest route ${route.hardest_send}.` : '.'}`
                : 'Log a bouldering session to set your grade.'}
            </p>
          </div>
        </section>

        <div className="mt-12 grid md:grid-cols-[3fr,2fr] gap-x-12 gap-y-12">
          <section className="ct-section">
            <GradePyramidCard key={refreshKey} />
          </section>
          <section className="ct-section">
            <ProgressTrendGraph key={refreshKey} />
          </section>
        </div>
      </div>
    )
  }

  // ClimberShape sits above the state-dependent body at a fixed position, so
  // switching states (or a background refresh) never remounts it.
  return (
    <>
      {settled && (
        <div className="px-4 md:px-8 pt-6 md:pt-10 max-w-5xl mx-auto text-ink"><ClimberShape user={user} /></div>
      )}
      {body}
    </>
  )
}
