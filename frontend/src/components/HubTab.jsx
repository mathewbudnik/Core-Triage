import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  getMeState, getPrescription, checkPrescriptionDrill, getTrainingLogs, getRehabPlan, getActivePlan,
} from '../api'
import { localTodayIso, toLocalIso } from '../lib/localDate'
import { stagger } from '../lib/motion'
import { rehabSummary, sendRowsFromLogs } from '../lib/homeStats'
import { sessionForDay } from '../lib/trainSessions'
import { getSessionTypeLabel } from '../lib/sessionType'
import { EXERCISES } from '../data/exercises'
import Photo from './ui/Photo'
import CardLabel from './ui/CardLabel'
import HomeHeader from './home/HomeHeader'
import ReadinessHero from './home/ReadinessHero'
import SessionCard from './home/SessionCard'
import WeekCard from './home/WeekCard'
import RehabCard from './home/RehabCard'
import SendsCard from './home/SendsCard'

/**
 * Home: how hard to push today (readiness), what you're doing today (the
 * session), and how the week is going (this week, rehab, recent sends).
 * Logged out, it's the injury-check pitch.
 */

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// The plan's next session within a week of `today`, for the rest-day card.
function nextSession(plan, today) {
  const [y, m, d] = today.split('-').map(Number)
  for (let i = 1; i <= 7; i += 1) {
    const day = new Date(y, m - 1, d + i)
    const s = sessionForDay(plan, toLocalIso(day))
    if (s) return { weekday: WEEKDAYS[day.getDay()], label: getSessionTypeLabel(s.type || s.session_type) || 'Session' }
  }
  return null
}

export default function HubTab({ user, onLoginClick }) {
  const [home, setHome] = useState(null)
  const [rx, setRx] = useState(null)
  const [checkingKey, setCheckingKey] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const reduce = useReducedMotion()
  const today = localTodayIso()

  useEffect(() => {
    const bump = () => setReloadKey((k) => k + 1)
    window.addEventListener('ct:session-logged', bump)
    return () => window.removeEventListener('ct:session-logged', bump)
  }, [])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    Promise.allSettled([
      getMeState(),
      getPrescription(today),
      getTrainingLogs(200),
      getRehabPlan(today),
      getActivePlan(), // 404s when there is no plan: any failure means no plan
    ]).then(([meR, rxR, logsR, rehabR, planR]) => {
      if (cancelled) return
      const value = (r, fallback) => (r.status === 'fulfilled' && r.value ? r.value : fallback)
      if (meR.status === 'rejected') console.error('[HubTab] state fetch failed', meR.reason)
      setRx(value(rxR, null))
      setHome({
        me: value(meR, {}),
        logs: value(logsR, []),
        rehab: rehabSummary(value(rehabR, null), EXERCISES),
        plan: value(planR, null),
      })
    })
    return () => { cancelled = true }
  }, [user, today, reloadKey])

  if (!user) {
    return (
      <div className="px-4 md:px-8 py-10 max-w-2xl mx-auto">
        <Photo name="home" className="mb-6" />
        <section className="ct-surface p-5">
          <CardLabel>Injury check</CardLabel>
          <p className="ct-body mt-2 max-w-lg">
            Five questions about where it hurts and how it happened. You get the likely cause, warning signs,
            and a rehab plan in three phases. No account needed.
          </p>
          <div className="flex flex-wrap gap-3 mt-5">
            <Link to="/triage" className="btn-primary">Check an injury</Link>
            <button type="button" onClick={onLoginClick} className="btn-secondary">Log in</button>
          </div>
        </section>
        <p className="ct-body-soft mt-10 pt-4 border-t border-line-strong max-w-lg">
          Log in to track sessions, see your grade pyramid, and get a weekly focus block for your weakest skill.
        </p>
      </div>
    )
  }

  async function handleCheckDrill(drillKey) {
    if (checkingKey) return
    setCheckingKey(drillKey)
    try {
      const res = await checkPrescriptionDrill({ drill_key: drillKey, date: today })
      setRx((prev) => ({ ...prev, prescription: res.prescription }))
      if (res.completed) getPrescription(today).then(setRx).catch(() => {})
    } catch (err) {
      console.error('[HubTab] check failed', err)
    } finally {
      setCheckingKey(null)
    }
  }

  const rise = (i) => (reduce ? {} : stagger(i))
  const plan = home?.plan || null
  const session = plan ? sessionForDay(plan, today) : null
  const logs = home?.logs || []
  const rehab = home?.rehab

  return (
    <div className="px-4 md:px-8 py-6 md:py-10 max-w-6xl mx-auto text-ink">
      <HomeHeader now={new Date()} displayName={user.display_name} />
      <div className="mt-6 grid lg:grid-cols-3 gap-4">
        <motion.div {...rise(0)} className="lg:col-span-2">
          <ReadinessHero today={today} logs={logs} apexGrade={home?.me?.apex_grade} />
        </motion.div>
        <motion.div {...rise(1)}>
          <SessionCard
            loading={!home}
            hasPlan={!!plan}
            session={session}
            next={plan && !session ? nextSession(plan, today) : null}
            rx={rx}
            hasSends={!!home?.me?.pentagon}
            onCheck={handleCheckDrill}
            checkingKey={checkingKey}
          />
        </motion.div>
      </div>
      {home ? (
        <div className="mt-4 grid lg:grid-cols-3 gap-4 lg:items-start">
          <motion.div {...rise(2)} className={rehab ? '' : 'lg:col-span-2'}>
            <WeekCard logs={logs} today={today} />
          </motion.div>
          {rehab && (
            <motion.div {...rise(3)}>
              <RehabCard rehab={rehab} />
            </motion.div>
          )}
          <motion.div {...rise(4)}>
            <SendsCard rows={sendRowsFromLogs(logs)} />
          </motion.div>
        </div>
      ) : (
        <div className="mt-4 ct-surface min-h-[160px]" aria-busy="true" />
      )}
    </div>
  )
}
