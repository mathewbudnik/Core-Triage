import { useEffect, useState } from 'react'
import SettingsSection from '../SettingsSection'
import EditClimbingProfileModal from './EditClimbingProfileModal'
import { getProfile } from '../../../api'
import { tokenForGrade } from '../../../lib/tier'
import { COLORS } from '../../../styles/tokens'
import {
  EXPERIENCE_LEVELS, DISCIPLINES, EQUIPMENT, WEAKNESSES, GOALS, WEEKDAYS, optionLabel,
} from '../../../data/profileOptions'

function vGradeNumber(g) {
  if (!g) return null
  const m = /^V(\d+)/i.exec(String(g).trim())
  return m ? parseInt(m[1], 10) : null
}

function listOrEmpty(options, items, empty) {
  return items?.length
    ? items.map((v) => optionLabel(options, v)).join(', ')
    : <span className="text-ink-muted">{empty}</span>
}

export default function ClimbingProfileSection({ user, onToast }) {
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    let alive = true
    getProfile().then((p) => { if (alive) setProfile(p) }).catch(() => {})
    return () => { alive = false }
  }, [user?.id])

  const maxBoulder = profile?.max_grade_boulder || null
  const maxRoute = profile?.max_grade_route || null
  const goal = profile?.goal_grade || null

  const currentN = vGradeNumber(maxBoulder)
  const goalN = vGradeNumber(goal)
  const gradesToGoal = currentN != null && goalN != null ? Math.max(0, goalN - currentN) : null

  const trainingDays = new Set(profile?.training_days || [])

  const rows = [
    ['Experience', optionLabel(EXPERIENCE_LEVELS, profile?.experience_level)],
    ['Discipline', optionLabel(DISCIPLINES, profile?.primary_discipline)],
    ['Session length', profile?.session_length_min ? `${profile.session_length_min} minutes` : ''],
    ['Main goal', optionLabel(GOALS, profile?.primary_goal)],
    ['Equipment', listOrEmpty(EQUIPMENT, profile?.equipment, 'None listed')],
    ['Working on', listOrEmpty(WEAKNESSES, profile?.weaknesses, 'Nothing picked yet')],
  ]

  return (
    <>
      <SettingsSection
        id="climbing"
        title="Climbing profile"
        sub="The assistant and your training plan read from this."
      >
        <div className="grid grid-cols-3 gap-6 pb-5 border-b border-line">
          <Grade label="Max boulder" value={maxBoulder} />
          <Grade label="Max route" value={maxRoute} />
          <Grade label="Goal" value={goal} />
        </div>
        {gradesToGoal != null && (
          <p className="ct-body-soft mt-3">
            {gradesToGoal === 0
              ? 'You have reached your goal grade. Time to set a new one.'
              : `${gradesToGoal} grade${gradesToGoal === 1 ? '' : 's'} between your max boulder and your goal.`}
          </p>
        )}

        <div className="mt-5">
          <p className="text-[14px] font-semibold text-ink">Days you climb</p>
          <div className="mt-2 grid grid-cols-7 gap-1 max-w-md">
            {WEEKDAYS.map(({ value: k, label: short }) => {
              const on = trainingDays.has(k)
              return (
                <span
                  key={k}
                  className={`py-2 text-center text-[13px] rounded-[3px] border ${
                    on ? 'bg-ink border-ink text-paper font-semibold' : 'border-line text-ink-muted'
                  }`}
                >
                  {short}
                </span>
              )
            })}
          </div>
          {trainingDays.size === 0 && (
            <p className="ct-meta mt-2">No days set yet. The training plan assumes three a week until you pick.</p>
          )}
        </div>

        <dl className="mt-6 border-t border-line">
          {rows.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[130px,1fr] sm:grid-cols-[160px,1fr] gap-4 py-2.5 border-b border-line">
              <dt className="text-[14px] text-ink-muted">{label}</dt>
              <dd className="text-[14px] text-ink">{value || <span className="text-ink-muted">Not set</span>}</dd>
            </div>
          ))}
        </dl>

        <button type="button" onClick={() => setEditing(true)} className="btn-secondary mt-5">
          Edit climbing profile
        </button>
      </SettingsSection>

      {editing && (
        <EditClimbingProfileModal
          profile={profile}
          onClose={() => setEditing(false)}
          onSaved={(next) => { setProfile(next); setEditing(false) }}
          onToast={onToast}
        />
      )}
    </>
  )
}

function Grade({ label, value }) {
  const color = value && /^V/i.test(value) ? tokenForGrade(value).c : undefined
  return (
    <div>
      <p className="text-[13px] text-ink-muted">{label}</p>
      <p className="text-[34px] font-bold leading-none mt-1 ct-tnum" style={{ color: color || COLORS.text }}>
        {value || <span className="text-ink-muted text-[21px]">Not set</span>}
      </p>
    </div>
  )
}
