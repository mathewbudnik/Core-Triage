import { COLORS } from '../styles/tokens'

export function painTone(v) {
  if (v <= 3) return COLORS.primary
  if (v <= 6) return COLORS.accent
  return COLORS.danger
}

// ── Guidance download ─────────────────────────────────────────────────────
// Bundles the diagnosis view as a plain-text file the user can save / share.
// Mobile Safari treats Blob downloads as files in the Files app.

export function buildGuidanceText(form, result) {
  const sev = result?.severity || {}
  const top = result?.buckets?.[0]
  const diffs = (result?.buckets || []).slice(1, 4)
  const plan = result?.plan || {}
  const flags = result?.red_flags || []
  const protocol = result?.return_protocol || []
  const mods = result?.training_modifications || []
  const citations = result?.citations || []

  const L = []
  const stamp = new Date().toLocaleString()
  L.push(`CoreTriage guidance summary`)
  L.push(`Generated: ${stamp}`)
  L.push('')
  L.push(`Region: ${form.region || '—'}`)
  L.push(`Onset: ${form.onset || '—'}`)
  L.push(`Mechanism: ${form.mechanism || '—'}`)
  L.push(`Pain: ${form.severity ?? '—'}/10`)
  if (form.signal_chips?.length) L.push(`Signals: ${form.signal_chips.join(', ')}`)
  if (form.free_text) L.push(`Notes: ${form.free_text}`)
  L.push('')
  L.push(`Severity: ${sev.label || sev.level || '—'}`)
  if (sev.action) L.push(`Action: ${sev.action}`)
  L.push('')

  if (flags.length) {
    L.push('Red flags')
    flags.forEach((f) => L.push(`  • ${f}`))
    L.push('')
  }

  if (top) {
    L.push('Most likely')
    L.push(`  ${top.title || ''}`)
    if (top.why) L.push(`  ${top.why}`)
    L.push('')
  }

  if (diffs.length) {
    L.push('Other possibilities')
    diffs.forEach((b, i) => {
      L.push(`  ${i + 2}. ${b.title || ''}`)
      if (b.why) L.push(`     ${b.why}`)
      if (b.matches_if?.length) {
        L.push(`     Looks like this if:`)
        b.matches_if.forEach((line) => L.push(`       • ${line}`))
      }
      if (b.not_likely_if?.length) {
        L.push(`     Less likely if:`)
        b.not_likely_if.forEach((line) => L.push(`       • ${line}`))
      }
      if (b.quick_test) L.push(`     Quick self-check: ${b.quick_test}`)
    })
    L.push('')
  }

  const planEntries = Object.entries(plan)
  if (planEntries.length) {
    L.push('Plan')
    planEntries.forEach(([section, lines]) => {
      L.push(`  ${section}`)
      ;(Array.isArray(lines) ? lines : [String(lines)]).forEach((line) => {
        L.push(`    • ${line}`)
      })
    })
    L.push('')
  }

  if (mods.length) {
    L.push('Training modifications')
    mods.forEach((m) => L.push(`  • ${m}`))
    L.push('')
  }

  if (protocol.length) {
    L.push('Return-to-climbing protocol')
    protocol.forEach((p) => L.push(`  • ${typeof p === 'string' ? p : (p.text || JSON.stringify(p))}`))
    L.push('')
  }

  if (citations.length) {
    L.push('Citations')
    citations.forEach((c) => {
      const txt = typeof c === 'string' ? c : (c.title || c.source || JSON.stringify(c))
      L.push(`  • ${txt}`)
    })
    L.push('')
  }

  L.push('')
  L.push('CoreTriage guidance is informational and not a substitute for in-person medical care.')
  return L.join('\n')
}

export function downloadGuidance(form, result) {
  try {
    const text = buildGuidanceText(form, result)
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const dateStr = new Date().toISOString().slice(0, 10)
    const region = (form.region || 'guidance').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const filename = `coretriage-${region}-${dateStr}.txt`
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (err) {
    console.error('downloadGuidance failed', err)
  }
}

// ── Result → view-model adapters ──────────────────────────────────────────

export function buildHero(result) {
  const top = result?.buckets?.[0]
  const severity = result?.severity?.level || 'moderate'
  const redFlags = result?.red_flags || []

  return {
    title: top?.title || result?.severity?.label || 'Likely overuse',
    why: top?.why || result?.severity?.action || '',
    redFlagBody: severity === 'severe' ? (redFlags[0] || result?.severity?.action) : null,
    actions: severity === 'severe' ? [] : deriveActionChips(result),
  }
}

export function deriveActionChips(result) {
  // Pull short ✓/✗ phrases from result.plan when present. Falls back to a
  // small generic set so the hero never renders an empty action row.
  const plan = result?.plan || {}
  const out = []
  const immediate = plan['Immediate next 7–10 days'] || plan['Immediate next 7-10 days'] || []
  for (const line of immediate) {
    const low = String(line).toLowerCase()
    if (out.length >= 2) break
    if (/\bice\b/.test(low))        out.push({ kind: 'do',   text: 'Ice 15 min' })
    else if (/elevat/.test(low))    out.push({ kind: 'do',   text: 'Elevate' })
    else if (/open[- ]?hand/.test(low)) out.push({ kind: 'do', text: 'Open-hand only' })
  }
  const avoid = plan['What to avoid for now'] || plan['Avoid'] || []
  for (const line of avoid) {
    const low = String(line).toLowerCase()
    if (out.length >= 4) break
    if (/crimp/.test(low))          out.push({ kind: 'dont', text: 'No crimping' })
    else if (/hangboard/.test(low)) out.push({ kind: 'dont', text: 'No hangboard' })
    else if (/campus/.test(low))    out.push({ kind: 'dont', text: 'No campusing' })
    else if (/dyno|dynamic/.test(low)) out.push({ kind: 'dont', text: 'No dynos' })
  }
  return out
}

export function buildAnswersStrip(form) {
  const sev = Number(form.severity) || 0
  const signals = (form.signal_chips || []).slice(0, 2).join(', ')
  const rows = [
    { label: 'Onset',     value: form.onset || '—' },
    { label: 'Pain',      value: `${sev}/10`, tone: painTone(sev) },
    { label: 'Mechanism', value: form.mechanism || '—' },
    { label: 'Signals',   value: signals || 'none' },
  ]
  // For finger triages, surface the structured fields the classifier used so
  // the user can see the picks that informed the diagnosis (A2 vs A4 hinge).
  if (form.region === 'Finger' && (form.which_finger || form.finger_location)) {
    const finger = [form.which_finger, form.finger_location].filter(Boolean).join(', ')
    rows.push({ label: 'Finger', value: finger || '—' })
  }
  return rows
}

export function buildDifferentials(result) {
  return (result?.buckets || []).slice(1, 4).map((b) => ({
    title: b.title || '',
    subtitle: b.why || '',
    matches_if: b.matches_if || [],
    not_likely_if: b.not_likely_if || [],
    quick_test: b.quick_test || '',
  }))
}
