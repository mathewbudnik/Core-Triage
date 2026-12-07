/**
 * Per-clip history of the numbers shown in "Your numbers", kept on the
 * device so a climber can compare against their own earlier clips on the
 * same wall angle. Nothing leaves localStorage.
 *
 * Entry = { key, date, context: { wallAngle, venue, discipline, grade, outcome },
 *           values: { armOpenShare, stillShare, adjustmentsPerPlacement,
 *                     hipsInsideShare, feetSetShare?, supportOverOneShare? } }
 */

const STORAGE_KEY = 'coretriage:movementAnalyzer:clipHistory'
const MAX_ENTRIES = 30
const MIN_MATCHES = 3

export function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((e) => e != null && typeof e === 'object' && !Array.isArray(e))
      : []
  } catch {
    return []
  }
}

function save(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Quota or private mode, silently skip.
  }
}

export function clipKey({ name, size, trimStartMs, trimEndMs }) {
  return [name, size, trimStartMs, trimEndMs].join('|')
}

/** Upsert by key (replaced entry moves to newest), keep the last 30, persist. */
export function recordClip(entry) {
  const next = [...loadHistory().filter((e) => e.key !== entry.key), entry].slice(-MAX_ENTRIES)
  save(next)
  return next
}

/**
 * Mean of pick(entry) over earlier entries on the same wall angle, or null
 * when fewer than 3 usable entries. pick returns number | null | undefined;
 * non-finite results are skipped.
 */
export function historyAverage(history, { wallAngle, excludeKey, pick }) {
  const nums = []
  for (const e of history ?? []) {
    if (e.key === excludeKey || e.context?.wallAngle !== wallAngle) continue
    const v = pick(e)
    if (typeof v === 'number' && Number.isFinite(v)) nums.push(v)
  }
  if (nums.length < MIN_MATCHES) return null
  return nums.reduce((a, b) => a + b, 0) / nums.length
}
