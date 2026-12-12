import { useEffect, useRef, useState } from 'react'
import { postCheckin } from '../../api'
import { FEEL_OPTIONS } from '../../lib/readiness'
import CardLabel from '../ui/CardLabel'
import Segmented from '../ui/Segmented'
import PainSlider from '../triage/PainSlider'

function regionName(region) {
  return String(region || 'injury').replace(/_/g, ' ').toLowerCase()
}

export default function CheckInCard({ today, injury, initial, onSaved, onCancel, focusOnMount = false, footer = null, className = '' }) {
  const rootRef = useRef(null)
  const [feel, setFeel] = useState(initial?.feel ?? null)
  const [pain, setPain] = useState(initial?.pain ?? 0)
  const [touched, setTouched] = useState(initial?.pain != null)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (focusOnMount) rootRef.current?.focus()
  }, [focusOnMount])

  const needsPain = Boolean(injury)
  const canSave = feel != null && (!needsPain || touched) && !saving

  function changePain(n) {
    setPain(n)
    setTouched(true)
  }

  async function save() {
    setSaving(true)
    setFailed(false)
    try {
      const data = await postCheckin({ date: today, feel, pain: needsPain ? pain : null })
      onSaved(data)
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <section ref={rootRef} tabIndex={-1} className={`ct-surface p-5 outline-none ${className}`}>
      <CardLabel as="h2">Check in</CardLabel>
      <p className="ct-body mt-2">How does your body feel?</p>
      <div className="mt-3">
        <Segmented id="checkin-feel" value={feel} options={FEEL_OPTIONS} onChange={setFeel} compact />
      </div>
      {needsPain && (
        <div className="mt-5">
          <p className="ct-body">Pain in your {regionName(injury.region)} today, 0–10</p>
          <div className="mt-2">
            <PainSlider value={pain} onChange={changePain} onCommit={() => setTouched(true)} unset={!touched} />
          </div>
        </div>
      )}
      <div className="flex items-center gap-3 mt-5">
        <button type="button" className="btn-primary disabled:opacity-40" disabled={!canSave} onClick={save}>
          Save
        </button>
        {onCancel && (
          <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        )}
        {failed && <p className="text-sm text-danger" role="alert">Couldn't save. Try again.</p>}
      </div>
      {footer && <div className="mt-5">{footer}</div>}
    </section>
  )
}
