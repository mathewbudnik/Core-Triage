/**
 * Tier system constants + helpers. Mirrors src/climb_grades.py's
 * tier mapping, but with hex tokens for theming.
 *
 * Each tier exposes three colours: light (tint), c (main), deep (outline).
 */

export const V_TIERS = ['v0','v1','v2','v3','v4','v5','v6','v7','v8','v9','v10']

// `rookie` is the pre-V0 state for climbers with no sends yet. It is not in
// V_TIERS; once a user logs a V0 the working tier moves to v0.
//
// Grade colours run as one difficulty ramp, cool to hot: green at V0 through
// blue and purple to deep red at V10+. Saturated enough to read as data on
// the parchment background, and ordered so a pyramid or chart shows
// difficulty at a glance. light/deep are tints for fills and outlines.
export const TIER_TOKENS = {
  rookie: { light: '#d6d0c4', c: '#9a9284', deep: '#5c564b' },
  v0:  { light: '#b5d6b9', c: '#4f9a5b', deep: '#2e5f37' },
  v1:  { light: '#a9d3c9', c: '#33917c', deep: '#1d5a4c' },
  v2:  { light: '#a4cbd6', c: '#2a8199', deep: '#17505f' },
  v3:  { light: '#a8c1e0', c: '#2f6fb0', deep: '#1a426b' },
  v4:  { light: '#b1b9e3', c: '#3f55b8', deep: '#253270' },
  v5:  { light: '#bfb4e0', c: '#5c47b0', deep: '#382a6c' },
  v6:  { light: '#d2b2dd', c: '#7d3ea6', deep: '#4b2465' },
  v7:  { light: '#e0b0d3', c: '#a0388d', deep: '#612055' },
  v8:  { light: '#ebb2c4', c: '#bb3566', deep: '#701e3c' },
  v9:  { light: '#efb6ad', c: '#c63a2c', deep: '#76221a' },
  v10: { light: '#dca8a2', c: '#8e1f1f', deep: '#541010' },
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
