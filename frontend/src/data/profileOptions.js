// Climbing-profile options shared by onboarding (ProfileSetup), the Settings
// editor, and the Settings display. `value` is what the backend stores and
// the plan generator filters on, so never change a value without a migration.

export const EXPERIENCE_LEVELS = [
  { value: 'beginner',     label: 'Beginner',     sub: 'Less than 2 years', years: 1 },
  { value: 'intermediate', label: 'Intermediate', sub: '2 to 5 years',      years: 3 },
  { value: 'advanced',     label: 'Advanced',     sub: '5 to 10 years',     years: 7 },
  { value: 'elite',        label: 'Elite',        sub: '10+ years',         years: 12 },
]

export const DISCIPLINES = [
  { value: 'bouldering',  label: 'Bouldering',  sub: 'Power and problem solving' },
  { value: 'sport',       label: 'Sport',       sub: 'Endurance and redpointing' },
  { value: 'trad',        label: 'Trad',        sub: 'Placing gear on long days out' },
  { value: 'competition', label: 'Competition', sub: 'Structured performance' },
]

export const EQUIPMENT = [
  { value: 'hangboard',      label: 'Hangboard' },
  { value: 'home_wall',      label: 'Home wall' },
  { value: 'gym_membership', label: 'Gym' },
  { value: 'outdoor_crag',   label: 'Outdoor crag' },
  { value: 'campus_board',   label: 'Campus board' },
  { value: 'system_wall',    label: 'System wall' },
]

export const WEAKNESSES = [
  { value: 'fingers',     label: 'Finger strength' },
  { value: 'power',       label: 'Power and contact' },
  { value: 'endurance',   label: 'Endurance and pump' },
  { value: 'footwork',    label: 'Footwork' },
  { value: 'mental',      label: 'Mental game' },
  { value: 'core',        label: 'Core tension' },
  { value: 'flexibility', label: 'Flexibility' },
  { value: 'technique',   label: 'Technique' },
]

export const GOALS = [
  { value: 'grade_progression', label: 'Climb a harder grade', sub: 'Send a target grade' },
  { value: 'route_endurance',   label: 'Route endurance',      sub: 'Link more moves before the pump' },
  { value: 'competition',       label: 'Competition',          sub: 'Peak for an event' },
  { value: 'injury_prevention', label: 'Stay injury-free',     sub: 'Build load slowly and stay healthy' },
  { value: 'general',           label: 'General fitness',      sub: 'Get better all round' },
]

export const WEEKDAYS = [
  { value: 'monday',    label: 'Mon' },
  { value: 'tuesday',   label: 'Tue' },
  { value: 'wednesday', label: 'Wed' },
  { value: 'thursday',  label: 'Thu' },
  { value: 'friday',    label: 'Fri' },
  { value: 'saturday',  label: 'Sat' },
  { value: 'sunday',    label: 'Sun' },
]

/** Label for a stored value, falling back to a sentence-cased version of it. */
export function optionLabel(options, value) {
  if (!value) return ''
  const hit = options.find((o) => o.value === value)
  if (hit) return hit.label
  const flat = String(value).replace(/_/g, ' ').toLowerCase().trim()
  return flat.charAt(0).toUpperCase() + flat.slice(1)
}
