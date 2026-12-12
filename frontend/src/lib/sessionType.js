/**
 * Color tokens + display labels for session types. Each color entry mirrors
 * the V-tier palette so Train's chromatic accents stay coherent with the
 * rest of the app.
 *
 * Backend produces lowercase types (hangboard, power, endurance, strength,
 * project, technique). UI displays them title-cased. Project + Technique
 * don't have their own color slots — they alias to Limit and Mobility
 * respectively so the splash stays inside the established palette.
 */
export const SESSION_TYPE_COLOR = {
  Power:     { c: '#ff6952', light: '#f0b2a8', deep: '#39211d' },   // skill power. Coral
  Limit:     { c: '#f5813d', light: '#f0c2a8', deep: '#39281d' },   // orange
  Endurance: { c: '#4abf85', light: '#b4e4cc', deep: '#1d392b' },   // sea green (fallback)
  Hangboard: { c: '#f2ba36', light: '#f0daa8', deep: '#39311d' },   // skill crimp. Gold
  Strength:  { c: '#f4a32a', light: '#f0d3a8', deep: '#392e1d' },   // amber
  Mobility:  { c: '#bd80db', light: '#d6afe9', deep: '#301d39' },   // skill mobility. Orchid
  Rest:      { c: 'transparent', light: 'transparent', deep: 'transparent' },
}

// Backend → color-key alias map. Lowercased input.
const COLOR_ALIAS = {
  hangboard:  'Hangboard',
  power:      'Power',
  endurance:  'Endurance',
  strength:   'Strength',
  project:    'Limit',     // send-focused effort, borrow clay ember
  technique:  'Mobility',  // movement work, borrow plum veil
  limit:      'Limit',
  mobility:   'Mobility',
  rest:       'Rest',
}

// Display label map. Lowercased input.
const TYPE_LABEL = {
  hangboard:  'Hangboard',
  power:      'Power',
  endurance:  'Endurance',
  strength:   'Strength',
  project:    'Project',
  technique:  'Technique',
  limit:      'Limit',
  mobility:   'Mobility',
  rest:       'Rest',
}

function lower(t) {
  return (t || '').toString().toLowerCase()
}

/**
 * Return { c, light, deep } for a session type. Case-insensitive. Handles
 * backend aliases (project → Limit color, technique → Mobility). Falls back
 * to Endurance (sage) for unknown / null / undefined inputs.
 */
export function getSessionTypeColor(type) {
  const key = COLOR_ALIAS[lower(type)] || type
  return SESSION_TYPE_COLOR[key] || SESSION_TYPE_COLOR.Endurance
}

/**
 * Title-cased display label for a session type. Case-insensitive.
 * Falls through to a naive title-case of the input when unknown so a future
 * backend addition still renders sensibly.
 */
export function getSessionTypeLabel(type) {
  if (!type) return null
  const key = lower(type)
  if (TYPE_LABEL[key]) return TYPE_LABEL[key]
  return key.charAt(0).toUpperCase() + key.slice(1)
}
