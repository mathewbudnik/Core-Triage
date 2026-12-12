import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Loader2 } from '../icons'
import { getSessions, getRehabPlan } from '../api'
import { useRehabProgress } from '../hooks/useRehabProgress'
import { pickRecoverSource } from '../lib/recoverSource'
import { readLastTriage } from '../lib/lastTriage'
import RecoverActiveView from './RecoverActiveView'
import RecoverEmptyView from './RecoverEmptyView'
import RecoverHeader from './recover/RecoverHeader'

export default function RecoverTab({ user, onLoginClick }) {
  const location = useLocation()
  const [loading, setLoading] = useState(true)
  const [recent, setRecent] = useState([])   // most recent triages, used for both active + empty
  const { checked, toggle, loading: progressLoading } = useRehabProgress(user)
  const [planData, setPlanData] = useState(null)   // getRehabPlan response with a plan, or null

  // A diagnosis from navigation state (a check just submitted) or the
  // sessionStorage cache. pickRecoverSource decides which one drives the page.
  const navResult = location.state?.triageResult ?? null
  const navForm   = location.state?.triageForm  ?? null
  const cached    = useMemo(() => readLastTriage(), [])

  useEffect(() => {
    if (!user) { setLoading(false); return }
    let cancelled = false
    const today = new Date().toLocaleDateString('en-CA')
    Promise.all([
      getSessions(5).catch(() => []),
      getRehabPlan(today).catch(() => null),
    ])
      .then(([sessions, plan]) => {
        if (cancelled) return
        setRecent(sessions || [])
        if (plan?.plan) setPlanData(plan)
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [user])

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-6 md:py-10 max-w-5xl mx-auto text-ink">
        <RecoverHeader title="Recover" srOnly />
        <div className="flex items-center justify-center py-24">
          <Loader2 size={20} className="text-primary animate-spin" />
        </div>
      </div>
    )
  }

  const source = pickRecoverSource({
    signedIn: !!user, plan: planData?.plan ?? null, navResult, navForm, cached, recent, now: new Date(),
  })

  if (source.kind === 'empty') return <RecoverEmptyView pastTriage={recent} />

  return (
    <RecoverActiveView
      severe={source.kind === 'severe'}
      triage={source.kind === 'severe'
        ? { id: 'severe', injury_area: source.region, created_at: new Date().toISOString() }
        : source.triage}
      diagnosis={source.diagnosis}
      diagnosisForm={source.diagnosisForm}
      savedSessionId={source.savedSessionId}
      signedIn={!!user}
      onLoginClick={onLoginClick}
      checked={checked}
      onToggle={toggle}
      progressLoading={progressLoading}
      recovering={source.fromPlan && planData ? { phase: planData.phase, last7: planData.last7 } : null}
    />
  )
}
