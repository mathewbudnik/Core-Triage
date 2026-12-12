/**
 * Tier system constants + helpers. Mirrors src/climb_grades.py's
 * tier mapping, but with hex tokens for theming.
 *
 * Each tier exposes three colours: light (text on a chip), c (mark), deep (chip fill).
 */

export const V_TIERS = ['v0','v1','v2','v3','v4','v5','v6','v7','v8','v9','v10']

// `rookie` is the pre-V0 state for climbers with no sends yet. It is not in
// V_TIERS; once a user logs a V0 the working tier moves to v0.
//
// Grade colours run as one difficulty ramp, cool to hot: green at V0 through
// blue and purple to deep red at V10+. Lifted to read as data on the
// dark card, and ordered so a pyramid or chart shows
// difficulty at a glance. light is text on a chip, deep is the chip fill.
export const TIER_TOKENS = {
  rookie: { light: '#c9cdca', c: '#8d938f', deep: '#262a2a' },
  v0:  { light: '#adebc2', c: '#4bd278', deep: '#1d3927' },
  v1:  { light: '#aeeadb', c: '#3ecca8', deep: '#1d3932' },
  v2:  { light: '#ace3ec', c: '#39bcd0', deep: '#1d3639' },
  v3:  { light: '#a8caf0', c: '#5294e0', deep: '#1d2a39' },
  v4:  { light: '#a8aff0', c: '#6c79ef', deep: '#1d2039' },
  v5:  { light: '#bea8f0', c: '#9b77ee', deep: '#261d39' },
  v6:  { light: '#d9acec', c: '#be73de', deep: '#311d39' },
  v7:  { light: '#ebade2', c: '#da6ccc', deep: '#391d36' },
  v8:  { light: '#f0a8ca', c: '#e45899', deep: '#391d2a' },
  v9:  { light: '#f0b4a8', c: '#ef6043', deep: '#39221d' },
  v10: { light: '#f0a8ad', c: '#e31c29', deep: '#391d1f' },
}

/** Map a V-grade string ('V0'..'V17') to a tier id. V10+ collapses to 'v10'. */
export function vGradeToTier(grade) {
  const m = /^V(\d{1,2})$/.exec(grade || '')
  if (!m) return null
  const n = Math.min(Number(m[1]), 10)
  return `v${n}`
}

/** YDS → tier map per the design chart. */
const YDS_TO_TIER = {
  '5.6':'v0','5.7':'v0','5.8':'v0','5.9':'v0',
  '5.10a':'v0','5.10b':'v0','5.10c':'v0','5.10d':'v0',
  '5.11a':'v1',
  '5.11b':'v2','5.11c':'v2',
  '5.11d':'v3',
  '5.12a':'v4','5.12b':'v4',
  '5.12c':'v5','5.12d':'v5',
  '5.13a':'v6',
  '5.13b':'v7',
  '5.13c':'v8',
  '5.13d':'v9',
  '5.14a':'v10','5.14b':'v10','5.14c':'v10','5.14d':'v10',
  '5.15a':'v10','5.15b':'v10','5.15c':'v10','5.15d':'v10',
}

export function ydsToTier(grade) {
  return YDS_TO_TIER[grade] || null
}

/** Pick the higher of two tier ids; null-safe. Both null => 'rookie'. */
export function maxTier(a, b) {
  if (!a) return b || 'rookie'
  if (!b) return a
  return V_TIERS.indexOf(a) >= V_TIERS.indexOf(b) ? a : b
}

/** Given a hardest-grade dict { boulder, route }, return the working tier id.
 * Returns 'rookie' for users with no logged sends. */
export function workingTierFromHardest(hardest) {
  const a = hardest?.boulder ? vGradeToTier(hardest.boulder) : null
  const b = hardest?.route   ? ydsToTier(hardest.route)      : null
  return maxTier(a, b) || 'rookie'
}

/** Return the next-higher tier id, or null if already at v10. */
export function nextTier(tierId) {
  if (tierId === 'rookie') return 'v0'
  const idx = V_TIERS.indexOf(tierId)
  if (idx < 0 || idx >= V_TIERS.length - 1) return null
  return V_TIERS[idx + 1]
}

/**
 * Resolve any climbing grade (V-grade or YDS) to its tier-token entry.
 * Falls back to v0 for unrecognised inputs so callers can always
 * read `.c` / `.light` / `.deep` without guarding. (Does NOT fall back to
 * 'rookie' — rookie is a pre-tier state for users with no logs, not a
 * fallback for unknown grade strings.)
 */
export function tokenForGrade(grade) {
  const tierId = vGradeToTier(grade) ?? ydsToTier(grade) ?? 'v0'
  return TIER_TOKENS[tierId]
}
