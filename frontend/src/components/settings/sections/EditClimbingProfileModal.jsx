import { useState } from 'react'
import { saveProfile } from '../../../api'
import Modal from '../../ui/Modal'
import { EXPERIENCE_LEVELS, DISCIPLINES, EQUIPMENT, WEAKNESSES, GOALS, WEEKDAYS } from '../../../data/profileOptions'


export default function EditClimbingProfileModal({ profile, onClose, onSaved, onToast }) {
  const [form, setForm] = useState({
    experience_level:    profile?.experience_level || '',
    primary_discipline:  profile?.primary_discipline || '',
    max_grade_boulder:   profile?.max_grade_boulder || '',
    max_grade_route:     profile?.max_grade_route || '',
    session_length_min:  profile?.session_length_min || '',
    primary_goal:        profile?.primary_goal || '',
    goal_grade:          profile?.goal_grade || '',
    training_days:       profile?.training_days || [],
    equipment:           profile?.equipment || [],
    weaknesses:          profile?.weaknesses || [],
  })
  const [saving, setSaving] = useState(false)

  function toggleArr(key, val) {
    setForm((f) => {
      const arr = f[key].includes(val) ? f[key].filter((v) => v !== val) : [...f[key], val]
      return { ...f, [key]: arr }
    })
  }

  async function save() {
    setSaving(true)
    try {
      const payload = { ...profile, ...form, session_length_min: parseInt(form.session_length_min, 10) || null }
      await saveProfile(payload)
      onSaved?.(payload)
    } catch (err) {
      onToast?.({ kind: 'error', message: err.message || 'Could not save climbing profile.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title="Edit climbing profile"
      subtitle="The assistant and your training plan update from this."
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="button" onClick={save} disabled={saving} className="btn-primary">
            {saving ? 'Saving' : 'Save changes'}
          </button>
        </div>
      }
    >
      <Selector label="Experience" value={form.experience_level} options={EXPERIENCE_LEVELS} onChange={(v) => setForm((f) => ({ ...f, experience_level: v }))} />
      <Selector label="Discipline" value={form.primary_discipline} options={DISCIPLINES} onChange={(v) => setForm((f) => ({ ...f, primary_discipline: v }))} />
      <div className="grid grid-cols-2 gap-x-3">
        <TextRow label="Max boulder grade" placeholder="V5" value={form.max_grade_boulder} onChange={(v) => setForm((f) => ({ ...f, max_grade_boulder: v }))} />
        <TextRow label="Max route grade" placeholder="5.11a" value={form.max_grade_route} onChange={(v) => setForm((f) => ({ ...f, max_grade_route: v }))} />
        <TextRow label="Goal grade" placeholder="V7" value={form.goal_grade} onChange={(v) => setForm((f) => ({ ...f, goal_grade: v }))} />
        <TextRow label="Session length (minutes)" type="number" value={form.session_length_min} onChange={(v) => setForm((f) => ({ ...f, session_length_min: v }))} />
      </div>
      <Selector label="Main goal" value={form.primary_goal} options={GOALS} onChange={(v) => setForm((f) => ({ ...f, primary_goal: v }))} />

      <MultiSelect label="Days you climb" value={form.training_days} options={WEEKDAYS} onToggle={(v) => toggleArr('training_days', v)} />
      <MultiSelect label="Equipment" value={form.equipment} options={EQUIPMENT} onToggle={(v) => toggleArr('equipment', v)} />
      <MultiSelect label="Working on" value={form.weaknesses} options={WEAKNESSES} onToggle={(v) => toggleArr('weaknesses', v)} />
    </Modal>
  )
}

function FieldLabel({ children }) {
  return <div className="text-[13px] font-medium text-ink-soft mt-4 mb-1.5">{children}</div>
}

const CHIP = 'px-3 py-1.5 rounded-[3px] text-[14px] border transition-colors '
const CHIP_ON = 'bg-ink border-ink text-paper font-medium'
const CHIP_OFF = 'border-line-strong text-ink-soft hover:border-ink hover:text-ink'

function TextRow({ label, value, onChange, type = 'text', placeholder }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="input-base"
      />
    </div>
  )
}

function Selector({ label, value, options, onChange }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={value === opt.value}
            className={CHIP + (value === opt.value ? CHIP_ON : CHIP_OFF)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function MultiSelect({ label, value, options, onToggle }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const on = value.includes(opt.value)
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onToggle(opt.value)}
              aria-pressed={on}
              className={CHIP + (on ? CHIP_ON : CHIP_OFF)}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
