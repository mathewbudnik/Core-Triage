import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Dumbbell, LogIn, Loader2, RefreshCw } from '../icons'
import { getProfile, getActivePlan, generatePlan, getTrainingLogs, getRehabPlan } from '../api'
import { getCached, setCached, invalidatePrefix } from '../lib/dataCache'
import { currentWeekDates, dayStatusFor, sessionForDay } from '../lib/trainSessions'
import { useMediaQuery } from '../hooks/useIsDesktop'
import { stagger } from '../lib/motion'
import { currentPlanWeek, planFinished } from '../lib/trainPlanWeeks'
import ProfileSetup from './ProfileSetup'
import WeekStrip from './train/WeekStrip'
import SessionCard from './train/SessionCard'
import PlanWeeksCard from './train/PlanWeeksCard'
import RehabNoteCard from './train/RehabNoteCard'
import SessionDetailSheet from './train/SessionDetailSheet'
import LogDrawer from './log/LogDrawer'
import { localTodayIso } from '../lib/localDate'

const PROFILE_CACHE_KEY = 'train.profile'
const PLAN_CACHE_KEY    = 'train.activePlan'

function friendlyPlanError(msg) {
  if (!msg) return 'Could not generate your plan.'
  if (msg.includes('plan_limit_reached')) {
    return 'You already have an active plan. Generate a new one only when you\'re ready to start fresh.'
  }
  return msg
}

function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-8 py-16 space-y-5">
      <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/25 flex items-center justify-center">
        <Icon size={24} className="text-primary" />
      </div>
      <div>
        <p className="font-semibold text-ink">{title}</p>
        <p className="text-sm text-ink-soft mt-1 max-w-xs">{body}</p>
      </div>
      {action}
    </div>
  )
}

// Week label over the page's one h1. The label follows today, not the selected day.
function TrainHeader({ plan, todayIso }) {
  const total = plan?.duration_weeks || 4
  const week = plan ? currentPlanWeek(plan, todayIso) : null
  const label = !plan ? null : planFinished(plan, todayIso) ? 'PLAN FINISHED' : week ? `WEEK ${week} OF ${total}` : null
  return (
    <header>
      {label && <p className="ct-label">{label}</p>}
      <h1 className="text-[28px] md:text-[34px] font-bold tracking-[-0.03em] leading-tight text-ink mt-1">Train</h1>
    </header>
  )
}

const safe = async (fn, fallback) => {
  try { return (await fn()) ?? fallback } catch { return fallback }
}

export default function TrainTab({ user, dbReady, onLoginClick }) {
  // Seed from cache so revisits paint instantly. We jump straight to 'ready'
  // when we already have a profile + plan in cache; the fetch below still
  // runs in the background to refresh.
  const cachedProfile = getCached(PROFILE_CACHE_KEY)
  const cachedPlan    = getCached(PLAN_CACHE_KEY)
  const [state, setState] = useState(() =>
    !user                       ? 'no-auth' :
    cachedProfile === undefined ? 'loading' :
    cachedProfile === null      ? 'setup'   :
                                  'ready'
  ) // loading | no-auth | setup | generating | ready | error
  const [profile, setProfile] = useState(cachedProfile ?? null)
  const [plan, setPlan] = useState(cachedPlan ?? null)
  const [error, setError] = useState(null)
  const [generating, setGenerating] = useState(false)

  const [selectedDay, setSelectedDay] = useState(() => localTodayIso())
  const [sheetOpen, setSheetOpen] = useState(false)
  const [logPrefill, setLogPrefill] = useState(null) // { sessionType, duration_min, date } | null
  const [logs, setLogs] = useState([])
  const [rehab, setRehab] = useState(null)

  const reduce = useReducedMotion()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const today = localTodayIso()

  const load = useCallback(async () => {
    if (!user) { setState('no-auth'); return }
    // Only show the full-screen loading state on a cold cache. Otherwise
    // the cached profile + plan stay on screen while the refresh runs.
    if (getCached(PROFILE_CACHE_KEY) === undefined) setState('loading')
    setError(null)
    try {
      const p = await getProfile().catch((err) => {
        if (err.message?.includes('404') || err.message?.includes('not set')) return null
        throw err
      })
      setCached(PROFILE_CACHE_KEY, p)  // null is a valid cached value here
      if (!p) { setState('setup'); return }
      setProfile(p)
      const activePlan = await getActivePlan().catch((err) => {
        if (err.message?.includes('404') || err.message?.includes('No active')) return null
        throw err
      })
      setCached(PLAN_CACHE_KEY, activePlan)
      setPlan(activePlan)
      setLogs(await safe(() => getTrainingLogs(200), []))
      setState('ready')
    } catch (err) {
      setError(err.message)
      setState('error')
    }
  }, [user])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!user) return undefined
    let cancelled = false
    safe(() => getRehabPlan(localTodayIso()), null).then((r) => { if (!cancelled) setRehab(r) })
    return () => { cancelled = true }
  }, [user])

  async function handleProfileComplete(savedProfile) {
    setProfile(savedProfile)
    setCached(PROFILE_CACHE_KEY, savedProfile)
    setState('generating')
    setGenerating(true)
    setError(null)
    try {
      await generatePlan({ use_injury_data: true })
      // Plan generation just produced a fresh plan; nuke any stale cached
      // plan so we don't briefly render the old one before the refresh.
      invalidatePrefix('train.')
      const activePlan = await getActivePlan()
      setPlan(activePlan)
      setCached(PLAN_CACHE_KEY, activePlan)
      setLogs(await safe(() => getTrainingLogs(200), []))
      setState('ready')
    } catch (err) {
      setError(friendlyPlanError(err.message))
      setState('ready')
    } finally {
      setGenerating(false)
    }
  }

  async function handleGeneratePlan() {
    setGenerating(true)
    setError(null)
    try {
      await generatePlan({ use_injury_data: true })
      invalidatePrefix('train.')
      const activePlan = await getActivePlan()
      setPlan(activePlan)
      setCached(PLAN_CACHE_KEY, activePlan)
    } catch (err) {
      setError(friendlyPlanError(err.message))
    } finally {
      setGenerating(false)
    }
  }

  const loggedDates = useMemo(() => new Set(logs.map((l) => l.date)), [logs])
  const weekDates = useMemo(() => currentWeekDates(selectedDay), [selectedDay])
  const session   = useMemo(() => sessionForDay(plan, selectedDay), [plan, selectedDay])
  const dayStatus = useMemo(() => dayStatusFor(selectedDay, plan, today), [plan, selectedDay, today])

  // ── Render branches ──────────────────────────────────────────────────────

  const shell = (children) => (
    <div className="relative px-4 md:px-8 py-6 md:py-10 max-w-5xl mx-auto text-ink">
      <TrainHeader plan={state === 'ready' ? plan : null} todayIso={today} />
      {children}
    </div>
  )

  if (state === 'no-auth') {
    return shell(
      <EmptyState
        icon={Dumbbell}
        title="Log in to see your training"
        body="A four-week plan built around your grades, schedule, and any injuries."
        action={
          <button onClick={onLoginClick} className="btn-primary flex items-center gap-2">
            <LogIn size={15} />
            Log in or create account
          </button>
        }
      />,
    )
  }

  if (state === 'loading') {
    return shell(
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 size={22} className="text-primary animate-spin" />
      </div>,
    )
  }

  if (state === 'setup') {
    return shell(
      <AnimatePresence>
        <motion.div key="setup" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <ProfileSetup user={user} onComplete={handleProfileComplete} />
        </motion.div>
      </AnimatePresence>,
    )
  }

  if (state === 'generating') {
    return shell(
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4 text-center px-8">
        <Loader2 size={28} className="text-primary animate-spin" />
        <div>
          <p className="text-[15px] font-extrabold text-ink -tracking-[0.01em]">Building your plan…</p>
          <p className="text-[12px] font-semibold text-ink-soft mt-1">
            Personalising sessions based on your profile and injury history.
          </p>
        </div>
      </div>,
    )
  }

  if (state === 'error') {
    return shell(
      <EmptyState
        icon={Dumbbell}
        title="Something went wrong"
        body={error || 'Could not load your training data.'}
        action={
          <button onClick={load}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl
                             text-[12px] font-bold text-ink
                             bg-card border border-line-strong
                             hover:border-primary/50 hover:text-primary transition-colors">
            <RefreshCw size={13} />
            Retry
          </button>
        }
      />,
    )
  }

  // state === 'ready'
  const card = (i, node) => (node ? <motion.div key={i} {...(reduce ? {} : stagger(i))}>{node}</motion.div> : null)

  const strip = plan && (
    <WeekStrip
      weekDates={weekDates}
      plan={plan}
      loggedDates={loggedDates}
      selectedDay={selectedDay}
      todayIso={today}
      onSelectDay={setSelectedDay}
    />
  )

  const sessionCard = (
    <SessionCard
      session={session}
      dayStatus={dayStatus}
      isoDate={selectedDay}
      todayIso={today}
      planId={plan?.id}
      logged={loggedDates.has(selectedDay)}
      noPlan={!plan}
      generating={generating}
      planError={error}
      planFinished={planFinished(plan, today)}
      onGenerate={handleGeneratePlan}
      onStart={() => setSheetOpen(true)}
      onLog={setLogPrefill}
    />
  )

  const planCard = plan && (
    <PlanWeeksCard plan={plan} todayIso={today} selectedDay={selectedDay} onSelectDay={setSelectedDay} />
  )

  const editProfile = (
    <>
      {plan && error && <p role="alert" className="mb-2 text-sm text-danger">{error}</p>}
      <button
        onClick={() => setState('setup')}
        className="text-[13px] font-medium text-primary hover:underline underline-offset-4"
      >
        Edit climbing profile
      </button>
    </>
  )

  return (
    <>
      {shell(
        isDesktop ? (
          <div className="mt-6 grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-6 items-start">
            <div data-col="main" className="space-y-4">
              {card(0, strip)}
              {card(1, sessionCard)}
            </div>
            <div data-col="side" className="space-y-4">
              {card(2, planCard)}
              {card(3, plan && rehab?.plan && rehab?.phase ? <RehabNoteCard rehab={rehab} /> : null)}
              <div className="pt-2">{editProfile}</div>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {card(0, strip)}
            {card(1, sessionCard)}
            {card(2, planCard)}
            {card(3, plan && rehab?.plan && rehab?.phase ? <RehabNoteCard rehab={rehab} /> : null)}
            <div className="pt-2">{editProfile}</div>
          </div>
        ),
      )}

      <SessionDetailSheet
        open={sheetOpen}
        session={session}
        onClose={() => setSheetOpen(false)}
        onLog={(prefill) => { setSheetOpen(false); setLogPrefill(selectedDay <= today ? { ...prefill, date: selectedDay } : prefill) }}
      />

      <LogDrawer
        open={!!logPrefill}
        onOpenChange={(v) => { if (!v) setLogPrefill(null) }}
        prefill={logPrefill || {}}
        user={user}
        onLogged={() => { setLogPrefill(null); load() }}
      />
    </>
  )
}
