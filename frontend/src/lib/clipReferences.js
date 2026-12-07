/**
 * Cited research references for the "Your numbers" report section.
 *
 * Only entries with verified: true are returned by getReference, so only
 * those can render. A 'direction' entry may be shown as a sentence about
 * the direction. It never becomes a pass/fail comparison.
 */

const BELTRAN = {
  authors: 'Beltrán, Richter, Köstermeyer, Heinkel',
  year: 2023,
  title: 'Climbing Technique Evaluation by Means of Skeleton Video Stream Analysis',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10574944/',
}

const BELTRAN_POPULATION =
  '21 videos of 4 experienced climbers. The thresholds were set by the authors\' climbing coach and then tuned, so they are not population norms.'
const BELTRAN_SETTING = 'Video of climbing, analyzed as a skeleton stream. 3D included angles, where 180 degrees is straight.'

export const REFERENCES = [
  {
    id: 'R1',
    claim: 'Hold the arm open while the feet are set, and after gripping.',
    kind: 'number',
    value: { elbow: 130, shoulder: 120 },
    unit: 'deg',
    source: BELTRAN,
    population: BELTRAN_POPULATION + ' Validation: precision 0.8 and recall 0.75 for decoupling, 0.7 and 0.85 for shoulder relaxing.',
    setting: BELTRAN_SETTING + ' Elbow is the angle at shoulder-elbow-wrist; shoulder is the angle at elbow-shoulder-hip. The paper\'s prose says 150 degrees, but Table 1 and the equations use 130 and 120, so those are used here.',
    verified: true,
  },
  {
    id: 'R2',
    claim: 'The supporting hand stays put during a reach.',
    kind: 'number',
    value: 1000,
    unit: 'ms',
    source: BELTRAN,
    population: BELTRAN_POPULATION + ' Validation: precision 0.7 and recall 0.75.',
    setting: BELTRAN_SETTING + ' Applies to the supporting hand during the reaching phase. It says nothing about how long the reach itself should take.',
    verified: true,
  },
  {
    id: 'R3',
    claim: 'Both feet stay set during a reach.',
    kind: 'number',
    value: true,
    source: BELTRAN,
    population: BELTRAN_POPULATION + ' Validation: precision 0.84 and recall 0.85.',
    setting: BELTRAN_SETTING + ' Flagged when either foot is moving or off the wall during the reaching phase.',
    verified: true,
  },
  {
    id: 'R4',
    claim: 'Experienced climbers keep the supporting arm more extended.',
    kind: 'direction',
    source: {
      authors: 'Asakawa & Sakamoto',
      year: 2019,
      title: 'Characteristics of counter-movements in sport climbing: a comparison between experienced climbers and beginners',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6451957/',
    },
    population: '9 climbers with a red-point grade around 8a, against 9 beginners.',
    setting: 'Easy vertical wall, 2D analysis. No number is shown because the paper\'s angle convention is internally inconsistent, so only the direction is used.',
    verified: true,
  },
]

let current = REFERENCES

/** Returns the reference with this id, or null when missing or unverified. */
export function getReference(id) {
  const ref = current.find((r) => r.id === id)
  return ref && ref.verified ? ref : null
}

/** Short line shown under a number. */
export function sourceLine(ref) {
  if (!ref) return ''
  if (ref.id === 'R4') {
    return '9 experienced climbers vs 9 beginners on a vertical wall (Asakawa & Sakamoto 2019)'
  }
  return 'Coach-set threshold, validated on 4 experienced climbers (Beltrán et al. 2023)'
}

/** Test only: swap the reference list while fn runs, then restore it. */
export function _withReferences(list, fn) {
  const prev = current
  current = list
  try {
    return fn()
  } finally {
    current = prev
  }
}
