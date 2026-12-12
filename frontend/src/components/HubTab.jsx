import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getMeState, getPentagonSnapshots, getPrescription, checkPrescriptionDrill, getTrainingStats,
} from '../api'
import { useHubData } from '../hooks/useHubData'
import { tokenForGrade } from '../lib/tier'
import Pentagon from './identity/Pentagon'
import Photo from './ui/Photo'
import CardLabel from './ui/CardLabel'
import IdentityLabel from './identity/IdentityLabel'
import PentagonMorphTimeline from './identity/PentagonMorphTimeline'
import HubStyleStrip from './hub/HubStyleStrip'
import PrescriptionCard from './hub/PrescriptionCard'
import SectionHeading from './ui/SectionHeading'
import ReadinessSection from './readiness/ReadinessSection'

/**
 * Home: who you are as a climber right now, and what to do this week.
 *
 * Top: the pentagon beside your hardest grade (the one rank in the app) and
 * your plain-language identity, with session counts underneath. Below, ruled
 * sections rather than boxes: this week's focus block, recent sends, and how
 * your shape has changed.
 */

function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function shortDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function gradeColor(grade) {
  return tokenForGrade(grade).c
}

function Stat({ label, value, unit }) {
  return (
    <div className="py-3 pr-4">
      <dt className="text-[13px] text-ink-muted">{label}</dt>
      <dd className="mt-1 text-[28px] font-semibold tracking-[-0.02em] leading-none text-ink ct-tnum">
        {value}
        {unit && <span className="ml-1 font-sans text-[13px] text-ink-muted">{unit}</span>}
      </dd>
    </div>
  )
}

function RecentSends({ sends }) {
  if (!sends?.length) {
    return <p className="ct-body-soft">No sends logged yet. Log a session and your sends show up here.</p>
  }
  return (
    <ul>
      {sends.map((s, i) => (
        <li key={`${s.sentAt}-${i}`} className="flex items-center gap-3 py-2.5 border-b border-line last:border-b-0">
          <span className="w-2.5 h-5 rounded-[2px] shrink-0" style={{ background: gradeColor(s.grade) }} aria-hidden="true" />
          <span className="text-[17px] font-bold text-ink w-14 ct-tnum">{s.grade}</span>
          <span className="ml-auto text-[13px] text-ink-muted ct-tnum">{shortDate(s.sentAt)}</span>
        </li>
      ))}
    </ul>
  )
}

export default function HubTab({ user, onLoginClick }) {
  const [state, setState] = useState(null)
  const [stats, setStats] = useState(null)
  const [snapshots, setSnapshots] = useState([])
  const [rx, setRx] = useState(null)
  const [checkingKey, setCheckingKey] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const { styleProfile } = useHubData(user)
  const today = localToday()

  useEffect(() => {
    const bump = () => setReloadKey((k) => k + 1)
    window.addEventListener('ct:session-logged', bump)
    return () => window.removeEventListener('ct:session-logged', bump)
  }, [])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    Promise.all([
      getMeState(),
      getPentagonSnapshots(6).catch(() => ({ snapshots: [] })),
      getPrescription(today).catch(() => null),
      getTrainingStats().catch(() => null),
    ])
      .then(([s, ss, r, st]) => {
        if (cancelled) return
        setState(s)
        setSnapshots((ss.snapshots || []).map((snap) => ({ capturedAt: snap.captured_at, axes: snap.axes })))
        setRx(r)
        setStats(st)
      })
      .catch((err) => {
        console.error('[HubTab] state fetch failed', err)
        if (!cancelled) setState({})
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

  const apex = state?.apex_grade
  const week = stats?.this_week
  const month = stats?.this_month

  return (
    <div className="px-4 md:px-8 py-6 md:py-10 max-w-5xl mx-auto text-ink">
      <Photo name="home" className="mb-8" />
      <ReadinessSection today={today} />
      <section className="grid md:grid-cols-[auto,1fr] gap-6 md:gap-12 items-center">
        <div className="mx-auto md:mx-0">
          <Pentagon axes={state?.pentagon} size={220} tier={state?.tier} showLabels showValues animate />
        </div>
        <div className="min-w-0">
          <p className="text-[13px] text-ink-muted">Hardest send</p>
          {apex ? (
            <p className="font-bold text-[72px] md:text-[96px] leading-[0.9] tracking-[-0.04em] ct-tnum"
               style={{ fontVariationSettings: "'opsz' 144" }}>
              {apex}
            </p>
          ) : state ? (
            <p className="font-bold text-[34px] md:text-[40px] leading-tight mt-1">Nothing logged yet</p>
          ) : (
            <p className="font-bold text-[34px] md:text-[40px] leading-tight mt-1 text-ink-muted" aria-busy="true">&nbsp;</p>
          )}
          <div className="mt-3">
            <IdentityLabel axes={state?.pentagon} recentSends={state?.recent_sends} variant="inline" />
          </div>
          <dl className="mt-6 grid grid-cols-3 border-t border-line-strong max-w-md">
            <Stat label="This week" value={week?.sessions ?? 0} unit={(week?.sessions ?? 0) === 1 ? 'session' : 'sessions'} />
            <Stat label="Last 30 days" value={month?.sessions ?? 0} unit={(month?.sessions ?? 0) === 1 ? 'session' : 'sessions'} />
            <Stat label="Hours, 30 days" value={month?.hours ?? 0} />
          </dl>
        </div>
      </section>

      <div className="mt-12 grid md:grid-cols-2 gap-x-12 gap-y-12">
        <section className="ct-section">
          <SectionHeading title="This week's focus" />
          <PrescriptionCard
            prescription={rx?.prescription}
            gapAxis={rx?.gap_axis}
            hasSends={!!state?.pentagon}
            onCheck={handleCheckDrill}
            checkingKey={checkingKey}
          />
        </section>

        <section className="ct-section">
          <SectionHeading title="Recent sends" action={<Link to="/progress" className="text-[13px] font-medium text-accent hover:underline underline-offset-4">All progress</Link>} />
          <RecentSends sends={state?.recent_sends} />
        </section>

        {(snapshots.length >= 2 || (styleProfile && styleProfile.confidence !== 'low')) && (
          <section className="ct-section md:col-span-2">
            <SectionHeading title="How your climbing has changed" />
            <div className="grid md:grid-cols-[1fr,280px] gap-8 items-start">
              {snapshots.length >= 2 ? <PentagonMorphTimeline snapshots={snapshots} /> : <div />}
              <HubStyleStrip profile={styleProfile} />
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
