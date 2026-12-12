import { mechanismsFor } from '../data/triageOptions'
import { chipsForRegion } from '../data/signalChips'

const BASE = ['area', 'onset', 'mechanism', 'pain', 'anythingElse']

export function stepsFor(zone) {
  if (zone !== 'Finger') return [...BASE]
  const steps = [...BASE]
  steps.splice(steps.indexOf('mechanism') + 1, 0, 'fingerDetails')
  return steps
}

export function pruneForZone(form, nextZone) {
  const next = { ...form, region: nextZone }
  if (!mechanismsFor(nextZone).some((m) => m.value === form.mechanism)) next.mechanism = ''
  if (nextZone !== 'Finger') {
    next.which_finger = ''
    next.finger_location = ''
    next.grip_mode = ''
  }
  const valid = new Set(chipsForRegion(nextZone).map((c) => c.id))
  next.signal_chips = (form.signal_chips || []).filter((id) => valid.has(id))
  return next
}
