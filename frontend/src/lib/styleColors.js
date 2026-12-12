/**
 * Color tokens + display labels for the five climb styles. Mirrors the
 * five stat axes in lib/stats.js so chips, stat radar, HubStyleStrip,
 * and the reward engine all read identically.
 *
 *   powerful   — explosive, contact-strength climbs
 *   crimpy     — finger-tension dominant climbs
 *   dynamic    — committing, momentum-based climbs
 *   technical  — body-position-dependent climbs
 *   mobility   — range / flexibility dominant climbs
 */
export const STYLE_ORDER = ['powerful', 'crimpy', 'dynamic', 'technical', 'mobility']

export const STYLE_COLOR = {
  powerful:  { c: '#ff6952', light: '#f0b2a8', deep: '#39211d' },   // skill power. Coral
  crimpy:    { c: '#f2ba36', light: '#f0daa8', deep: '#39311d' },   // skill crimp. Gold
  dynamic:   { c: '#53a3ea', light: '#a8cef0', deep: '#1d2c39' },   // skill dynamic. Sky blue
  technical: { c: '#84c757', light: '#c7e6b3', deep: '#29391d' },   // skill technique. Leaf
  mobility:  { c: '#bd80db', light: '#d6afe9', deep: '#301d39' },   // skill mobility. Orchid
}

const STYLE_LABEL = {
  powerful:  'Powerful',
  crimpy:    'Crimpy',
  dynamic:   'Dynamic',
  technical: 'Technical',
  mobility:  'Mobility',
}

export function getStyleLabel(key) {
  return STYLE_LABEL[key] ?? key
}
