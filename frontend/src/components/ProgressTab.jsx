import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { TrendingUp, LogIn, Loader2, Dumbbell } from '../icons'
import { getProfile, getMe, getTrainingLogs, getMeState, getPentagonSnapshots, getTrainingStats } from '../api'
import { useHubData } from '../hooks/useHubData'
import { useMediaQuery } from '../hooks/useIsDesktop'
import { localTodayIso } from '../lib/localDate'
import { stagger } from '../lib/motion'
import { progressWindow, sendsByGrade, preferredDiscipline } from '../lib/progressStats'
import DisplayNamePromptModal from './DisplayNamePromptModal'
import Segmented from './ui/Segmented'
import HardestSendCard from './progress/HardestSendCard'
import PyramidCard from './progress/PyramidCard'
import SendsPerWeekCard from './progress/SendsPerWeekCard'
import SkillsCard from './progress/SkillsCard'
import StatsStrip from './progress/StatsStrip'
import ClimbingChangeCard from './progress/ClimbingChangeCard'

const STORAGE_KEY = 'ct.progress.discipline'
const LOG_LIMIT = 365
const DISCIPLINES = [
  { value: 'boulder', label: 'Boulder' },
  { value: 'route', label: 'Route' },
]

function readStoredDiscipline() {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'boulder' || v === 'route' ? v : null
  } catch { return null }
}

function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-8 py-16 space-y-5">
      <Icon size={28} className="text-orange" />
      <div>
        <p className="text-[21px] font-bold text-ink">{title}</p>
        <p className="ct-body-soft mt-1 max-w-xs">{body}</p>
      </div>
      {action}
    </div>
  )
}

function Header({ ready, discipline, onDiscipline }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {ready && <p className="ct-label">LAST 12 WEEKS</p>}
        <h1 className="text-[28px] md:text-[34px] font-bold tracking-[-0.03em] leading-tight text-ink mt-1">Progress</h1>
      </div>
      {ready && <Segmented id="progress-discipline" value={discipline} options={DISCIPLINES} onChange={onDiscipline} />}
    </header>
  )
}

export default function ProgressTab({ user, onUserChange, onLoginClick }) {
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const wide = useMediaQuery('(min-width: 1024px)')
  const { styleProfile } = useHubData(user)
  const [state, setState] = useState('loading')
  const [error, setError] = useState(null)
  const [displayName, setDisplayName] = useState(user?.display_name ?? null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [data, setData] = useState(null)
  const [picked, setPicked] = useState(readStoredDiscipline)
  const [derived, setDerived] = useState(null)
  const played = useRef(false)
  const requestId = useRef(0)

  useEffect(() => {
    const bump = () => setRefreshKey((k) => k + 1)
    window.addEventListener('ct:session-logged', bump)
    return () => window.removeEventListener('ct:session-logged', bump)
  }, [])

  useEffect(() => { setDisplayName(user?.display_name ?? null) }, [user?.display_name])

  const load = useCallback(async () => {
    const myId = ++requestId.current
    const latest = () => myId === requestId.current
    if (!user) { setState('no-auth'); return }
    // A background refresh keeps the data on screen; only a first load, or a
    // retry from an empty or error state, shows the spinner.
    setState((s) => (s === 'ready' ? s : 'loading')); setError(null)
    try {
      const p = await getProfile().catch((err) => {
        if (err.message?.includes('404') || err.message?.includes('not set')) return null
        throw err
      })
      if (!latest()) return
      if (!p) { setState('no-profile'); return }
      if (!displayName) { setState('needs-name'); return }
      const [logs, me, snaps, stats] = await Promise.all([
        getTrainingLogs(LOG_LIMIT),
        getMeState().catch(() => null),
        getPentagonSnapshots(6).catch(() => ({ snapshots: [] })),
        getTrainingStats().catch(() => null),
      ])
      if (!latest()) return
      // Fixed at the first load so a refresh never flips the view.
      setDerived((d) => d ?? preferredDiscipline(logs || [], localTodayIso()))
      // A refresh whose me or stats call failed keeps the previous value.
      setData((prev) => ({
        logs: logs || [],
        me: me ?? prev?.me ?? null,
        snapshots: snaps?.snapshots || [],
        stats: stats ?? prev?.stats ?? null,
      }))
      setState('ready')
    } catch (err) {
      if (!latest()) return
      // A failed background refresh keeps the data already shown.
      setError(err.message); setState((s) => (s === 'ready' ? s : 'error'))
    }
  }, [user, displayName])

  useEffect(() => { load() }, [load, refreshKey])
  useEffect(() => { if (state === 'ready') played.current = true }, [state])

  const today = localTodayIso()
  const logs = data?.logs
  const discipline = picked ?? derived ?? 'boulder'
  const pick = (value) => {
    setPicked(value)
    try { localStorage.setItem(STORAGE_KEY, value) } catch { /* storage unavailable */ }
  }

  const cards = useMemo(() => {
    if (!logs) return null
    const { fromIso, toIso } = progressWindow(today)
    const other = discipline === 'boulder' ? 'route' : 'boulder'
    return {
      rows: sendsByGrade(logs, discipline, fromIso, toIso),
      otherHardest: sendsByGrade(logs, other, fromIso, toIso)[0]?.grade ?? null,
    }
  }, [logs, discipline, today])

  if (state === 'no-auth') {
    return (
      <EmptyState icon={TrendingUp} title="Log in to see your progress"
        body="Your hardest sends, grade pyramid, and weekly volume, built from the sessions you log."
        action={<button onClick={onLoginClick} className="btn-primary flex items-center gap-2"><LogIn size={15}/>Log in or create account</button>} />
    )
  }

  const ready = state === 'ready' && !!cards
  const rise = (i) => (reduce || played.current ? {} : stagger(i))
  const wrap = (i, node, extra = '') => <motion.div {...rise(i)} className={extra}>{node}</motion.div>

  let body
  if (state === 'loading' || (state === 'ready' && !cards)) {
    body = <div className="flex items-center justify-center py-24"><Loader2 size={24} className="text-orange animate-spin"/></div>
  } else if (state === 'no-profile') {
    body = (
      <EmptyState icon={Dumbbell} title="Set up your climbing profile first"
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
          // Setting the name re-runs load, which fetches the data. Refresh the
          // user from /me and lift it so App.jsx's `user` carries the new
          // display_name; otherwise navigating away and back re-seeds null
          // through the user-prop sync effect and the modal pops again.
          setDisplayName(name)
          try {
            const fresh = await getMe()
            if (fresh) onUserChange?.(fresh)
          } catch { /* the name is already set locally */ }
        }} />
      </div>
    )
  } else {
    const hardest = wrap(0, <HardestSendCard rows={cards.rows} otherHardest={cards.otherHardest} discipline={discipline} />)
    const pyramid = wrap(1, <PyramidCard rows={cards.rows} discipline={discipline} />)
    const weekly = wrap(2, <SendsPerWeekCard logs={logs} discipline={discipline} todayIso={today} limitReached={logs.length >= LOG_LIMIT} />)
    const skills = wrap(3, <SkillsCard axes={data.me?.pentagon ?? null} recentSends={data.me?.recent_sends ?? []} />)
    body = (
      <>
        {wide ? (
          <div className="grid grid-cols-3 gap-4 items-start">
            <div className="space-y-4">{hardest}{skills}</div>
            {pyramid}
            {weekly}
          </div>
        ) : (
          <div className="space-y-4">{hardest}{pyramid}{weekly}{skills}</div>
        )}
        {wrap(4, <StatsStrip stats={data.stats} />, 'mt-4')}
        {data.snapshots.length >= 2 || (styleProfile && styleProfile.confidence !== 'low')
          ? wrap(5, <ClimbingChangeCard
              snapshots={data.snapshots.map((s) => ({ capturedAt: s.captured_at, axes: s.axes }))}
              styleProfile={styleProfile} />, 'mt-4')
          : null}
      </>
    )
  }

  return (
    <div className="px-4 md:px-8 py-6 md:py-10 max-w-5xl mx-auto text-ink">
      <Header ready={ready} discipline={discipline} onDiscipline={pick} />
      <div className="mt-6">{body}</div>
    </div>
  )
}
