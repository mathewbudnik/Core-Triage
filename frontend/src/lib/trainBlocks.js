const STEP_WORD = (n) => `${n} ${n === 1 ? 'step' : 'steps'}`

function mainMeasure(block) {
  const sets = Number(block?.sets)
  if (!sets) return null
  const reps = block.reps == null ? '' : String(block.reps)
  return reps && reps.length <= 8 ? `${sets} × ${reps}` : `${sets} ${sets === 1 ? 'set' : 'sets'}`
}

export function blocksFor(session) {
  if (!session) return []
  const out = []
  const warm = Array.isArray(session.warm_up) ? session.warm_up : []
  if (warm.length) {
    out.push({ key: 'warm-up', kind: 'warm-up', title: 'Warm-up', measure: STEP_WORD(warm.length), steps: warm })
  }
  ;(Array.isArray(session.main) ? session.main : []).forEach((block, i) => {
    out.push({
      key: `main-${i}`,
      kind: 'main',
      title: block?.exercise || block?.name || `Exercise ${i + 1}`,
      measure: mainMeasure(block),
      block,
    })
  })
  const cool = Array.isArray(session.cool_down) ? session.cool_down : []
  if (cool.length) {
    out.push({ key: 'cool-down', kind: 'cool-down', title: 'Cool-down', measure: STEP_WORD(cool.length), steps: cool })
  }
  return out
}
