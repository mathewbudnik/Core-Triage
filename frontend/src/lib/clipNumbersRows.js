// Rows for the "Your numbers" card: copy and ordering only, no measuring.
import { getReference, sourceLine } from './clipReferences.js'
import { historyAverage } from './clipHistory.js'

export const TRACKING_NOTE =
  "Couldn't follow your hands well enough on this clip to break it into moves. Filming closer and from the side helps."

const MAX_JUMPS = 3
const DEFAULT_ORDER = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6']
const FOCUS_FIRST = {
  arms: ['M1'],
  feet: ['M3', 'M5'],
  hips: ['M4'],
  sequencing: ['M5', 'M6'],
  dynamic: ['M5', 'M6'],
}

const pct = (share) => `${Math.round(share * 100)}%`
const seconds = (ms) => (ms / 1000).toFixed(1)
const cap = (list) => list.filter((t) => Number.isFinite(t)).slice(0, MAX_JUMPS)

function median(xs) {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

// "Your last 3 vertical clips: 20%", or null with fewer than 3 same-wall clips.
function historyLine({ history, context, key, pick, format }) {
  const wallAngle = context?.wallAngle
  const avg = historyAverage(history, { wallAngle, excludeKey: key, pick })
  if (avg == null) return null
  const n = (history ?? []).filter((e) => {
    if (e.key === key || e.context?.wallAngle !== wallAngle) return false
    const v = pick(e)
    return typeof v === 'number' && Number.isFinite(v)
  }).length
  return `Your last ${n} ${wallAngle} clips: ${format(avg)}`
}

// Coach-set comparison text, only when its reference is verified.
const coachTarget = (id, text) => (getReference(id) ? `Coach-set target: ${text}` : null)
// The short source line plus the full entry, shown when the line is tapped.
const refSource = (id) => {
  const ref = getReference(id)
  return ref ? { source: sourceLine(ref), sourceRef: ref } : {}
}

const checkedNote = (ms) => ({ text: `Over ${seconds(ms)} s of checked time`, source: null, muted: true })

function row(id, title, value, fields = {}) {
  return {
    id, title, value, comparison: null, source: null, sourceRef: null, notes: [], timestamps: [], ...fields,
  }
}

function armRow(s, ctx) {
  const m = s.armOpen
  if (!m) return null
  const hist = historyLine({ ...ctx, pick: (e) => e.values?.armOpenShare, format: pct })
  const notes = []
  if (hist) notes.push({ text: hist, source: null })
  const r4 = getReference('R4')
  if (r4) {
    notes.push({
      text: 'Experienced climbers keep the supporting arm straighter than beginners do.',
      source: sourceLine(r4),
      sourceRef: r4,
    })
  }
  notes.push(checkedNote(m.checkedMs))
  const when = m.phases?.includes('grip')
    ? 'while your feet move and while you hold a grip'
    : 'while your feet move'
  return row('M1', 'Arm open while setting feet', `${pct(m.openShare)} of the time`, {
    comparison: coachTarget('R1', `elbow at least 130° and shoulder at least 120° ${when}`),
    ...refSource('R1'),
    notes,
    timestamps: cap(m.longestBelow ? [m.longestBelow.startMs] : []),
  })
}

function stillRow(s, ctx) {
  const m = s.stillness
  if (!m || m.stillShare == null) return null
  return row('M2', 'Time spent still', `${pct(m.stillShare)} of the clip`, {
    comparison: historyLine({ ...ctx, pick: (e) => e.values?.stillShare, format: pct }),
    timestamps: cap((m.longPauses ?? []).map((p) => p.startMs)),
  })
}

function feetRow(s, ctx) {
  const m = s.feet
  if (!m || m.adjustmentsPerPlacement == null) return null
  return row('M3', 'Foot adjustments', `${m.adjustmentsPerPlacement.toFixed(1)} per placement`, {
    comparison: historyLine({
      ...ctx,
      pick: (e) => e.values?.adjustmentsPerPlacement,
      format: (v) => `${v.toFixed(1)} per placement`,
    }),
    timestamps: cap(m.worst ? [m.worst.ts] : []),
  })
}

function hipsRow(s, ctx) {
  const m = s.hipsOverFeet
  const wall = ctx.context?.wallAngle
  if (!m || (wall !== 'vertical' && wall !== 'overhang')) return null
  return row('M4', 'Hips centered between your feet', `${pct(m.insideShare)} of still time`, {
    comparison: historyLine({ ...ctx, pick: (e) => e.values?.hipsInsideShare, format: pct }),
    notes: [checkedNote(m.checkedMs)],
  })
}

function feetSetRow(mv) {
  const m = mv?.feetSetBeforeReach
  if (!m) return null
  return row('M5', 'Feet set before reaching', `${m.feetSet} of ${m.reaches} reaches`, {
    comparison: coachTarget('R3', 'both feet stay put through the reach'),
    ...refSource('R3'),
    timestamps: cap((m.reachList ?? []).filter((r) => !r.feetSet).map((r) => r.leaveMs)),
  })
}

function supportRow(mv) {
  const m = mv?.supportingHand
  if (!m) return null
  const med = median(m.reachDurationsMs ?? [])
  const over = []
  ;(m.supportMovingMs ?? []).forEach((ms, i) => {
    const leave = mv.feetSetBeforeReach?.reachList?.[i]?.leaveMs
    if (ms > 1000 && leave != null) over.push(leave)
  })
  return row('M6', 'Other hand stayed put', `${m.reaches - m.overOneSecond} of ${m.reaches} reaches`, {
    comparison: coachTarget('R2', 'the supporting hand moves for no more than 1 second'),
    ...refSource('R2'),
    notes: med == null ? [] : [{ text: `Your reaches took ${seconds(med)} s on average`, source: null }],
    timestamps: cap(over),
  })
}

export function buildNumberRows({ staticM, moveM, tracking, context, history, key }) {
  const s = staticM ?? {}
  const ctx = { history, context, key }
  const built = {
    M1: armRow(s, ctx),
    M2: stillRow(s, ctx),
    M3: feetRow(s, ctx),
    M4: hipsRow(s, ctx),
    M5: feetSetRow(moveM),
    M6: supportRow(moveM),
  }
  const order = []
  for (const tag of context?.focus ?? []) {
    for (const id of FOCUS_FIRST[tag] ?? []) if (!order.includes(id)) order.push(id)
  }
  for (const id of DEFAULT_ORDER) if (!order.includes(id)) order.push(id)
  return order.map((id) => built[id]).filter(Boolean)
}

export function trackingNote(tracking) {
  return tracking && tracking.ok === false ? TRACKING_NOTE : null
}

/** Plain-language lines for the last move before the fall, or null. */
export function buildFallMove(fallMove) {
  if (!fallMove) return null
  const avg = fallMove.average ?? {}
  const lines = []
  if (fallMove.supportMovingMs != null) {
    lines.push(
      `Other hand moved for ${seconds(fallMove.supportMovingMs)} s` +
        (avg.supportMovingMs != null ? ` (your other reaches: ${seconds(avg.supportMovingMs)} s)` : ''),
    )
  }
  if (fallMove.feetSet != null) {
    lines.push(
      (fallMove.feetSet ? 'Feet were set' : 'Feet were moving') +
        (avg.feetSetShare != null ? ` (your other reaches: set on ${pct(avg.feetSetShare)})` : ''),
    )
  }
  if (fallMove.armOpenShare != null) {
    lines.push(
      `Arm open ${pct(fallMove.armOpenShare)} of the reach` +
        (avg.armOpenShare != null ? ` (your other reaches: ${pct(avg.armOpenShare)})` : ''),
    )
  }
  if (!lines.length) return null
  return { heading: 'Your last move before the fall', lines, leaveMs: fallMove.leaveMs }
}
