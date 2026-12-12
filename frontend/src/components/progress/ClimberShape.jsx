import { useEffect, useState } from 'react'
import { getMeState, getPentagonSnapshots, getTrainingStats } from '../../api'
import { useHubData } from '../../hooks/useHubData'
import Pentagon from '../identity/Pentagon'
import IdentityLabel from '../identity/IdentityLabel'
import PentagonMorphTimeline from '../identity/PentagonMorphTimeline'
import HubStyleStrip from '../hub/HubStyleStrip'
import SectionHeading from '../ui/SectionHeading'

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

/**
 * The pentagon beside the hardest send and identity, with session counts,
 * then how the shape has changed. Fetches its own data.
 */
export default function ClimberShape({ user }) {
  const [state, setState] = useState(null)
  const [stats, setStats] = useState(null)
  const [snapshots, setSnapshots] = useState([])
  const [reloadKey, setReloadKey] = useState(0)
  const { styleProfile } = useHubData(user)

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
      getTrainingStats().catch(() => null),
    ])
      .then(([s, ss, st]) => {
        if (cancelled) return
        setState(s)
        setSnapshots((ss.snapshots || []).map((snap) => ({ capturedAt: snap.captured_at, axes: snap.axes })))
        setStats(st)
      })
      .catch((err) => {
        console.error('[ClimberShape] state fetch failed', err)
        if (!cancelled) setState({})
      })
    return () => { cancelled = true }
  }, [user, reloadKey])

  const apex = state?.apex_grade
  const week = stats?.this_week
  const month = stats?.this_month

  return (
    <div>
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

      {(snapshots.length >= 2 || (styleProfile && styleProfile.confidence !== 'low')) && (
        <section className="ct-section mt-12">
          <SectionHeading title="How your climbing has changed" />
          <div className="grid md:grid-cols-[1fr,280px] gap-8 items-start">
            {snapshots.length >= 2 ? <PentagonMorphTimeline snapshots={snapshots} /> : <div />}
            <HubStyleStrip profile={styleProfile} />
          </div>
        </section>
      )}
    </div>
  )
}
