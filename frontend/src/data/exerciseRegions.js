// Which body map regions a rehab exercise works, for the highlight figure on
// each exercise card. Region "parts" are the ids in anatomyRegions.js without
// the -left / -right suffix, so both sides light up.

const FRONT = ['neck', 'shoulder', 'chest', 'upper-arm', 'elbow', 'forearm', 'hand', 'core', 'hip', 'thigh', 'knee', 'shin', 'foot']
const BACK = [
  'neck-upper-trap', 'posterior-shoulder', 'upper-back-scapula', 'lats', 'lower-back', 'triceps', 'elbow-back',
  'forearm-back', 'hand-back', 'glutes', 'hamstrings', 'knee-back', 'calf-achilles', 'heel-foot',
]
const ALL = [...FRONT, ...BACK]
const UPPER = ['shoulder', 'chest', 'upper-arm', 'elbow', 'forearm', 'hand', 'core', 'posterior-shoulder', 'upper-back-scapula', 'lats', 'triceps', 'forearm-back', 'hand-back']
const LEG = ['hip', 'thigh', 'knee', 'shin', 'foot', 'glutes', 'hamstrings', 'knee-back', 'calf-achilles', 'heel-foot']
const POSTERIOR_CHAIN = ['lower-back', 'glutes', 'hamstrings', 'calf-achilles']

// Checked in order; every rule that matches adds its parts.
const RULES = [
  [/full body|full system|whole body|heart and lungs|cardiovascular|sport-specific full reload|climbing-specific load tolerance|all major joints/, ALL],
  [/full upper body|fingers, shoulders, and core/, UPPER],
  [/full leg|whole lower body|proprioception and full leg/, LEG],
  [/posterior chain/, POSTERIOR_CHAIN],
  [/pulling chain/, ['lats', 'upper-back-scapula', 'upper-arm', 'forearm', 'hand']],
  [/finger|pulley|palm|thumb|(?<!of-)hand\b|grip/, ['hand']],
  [/back-of-hand/, ['hand-back', 'forearm-back']],
  [/wrist|forearm/, ['forearm', 'forearm-back']],
  [/inner elbow|inner forearm/, ['elbow', 'forearm']],
  [/outer elbow|outer forearm|extensor/, ['forearm-back', 'elbow-back']],
  [/elbow/, ['elbow']],
  [/bicep|elbow flexor/, ['upper-arm']],
  [/tricep/, ['triceps', 'elbow-back']],
  [/back of (the )?shoulder|posterior shoulder|rear delt|rear shoulder|rotator cuff/, ['posterior-shoulder']],
  [/front shoulder|top of the shoulder|shoulder joint|shoulder complex|shoulder and surrounding/, ['shoulder', 'posterior-shoulder']],
  [/chest|\bpec/, ['chest']],
  [/serratus|armpit/, ['chest', 'lats']],
  [/upper trap/, ['neck-upper-trap']],
  [/trap|rhomboid|mid-back|mid back|thoracic|shoulder blade|scapul|upper back|postural muscles|cervicothoracic/, ['upper-back-scapula']],
  [/\blats?\b|latissimus|teres/, ['lats']],
  [/neck|cervical|suboccipital|longus|base of skull/, ['neck', 'neck-upper-trap']],
  [/core|abdomin|\babs\b|oblique|rectus|transverse|diaphragm|breathing|rib/, ['core']],
  [/lower back|lumbar|whole spine|full spine|spine-neutral|spinal|paraspinal|multifidus|quadratus|hinging/, ['lower-back']],
  [/glute|hip extension|deep hip rotator|deep external rotator/, ['glutes']],
  [/hip/, ['hip']],
  [/hamstring/, ['hamstrings']],
  [/\bquads?\b|thigh|vmo/, ['thigh']],
  [/knee|kneecap|patell/, ['knee']],
  [/calf|gastroc|soleus|achilles/, ['calf-achilles']],
  [/ankle|talocrural|foot/, ['foot', 'heel-foot']],
]

// When the text names no body part ("Muscles around the injury site"), use
// the injury's own area.
const REGION_DEFAULTS = {
  Finger: ['hand'],
  Wrist: ['forearm', 'forearm-back'],
  Elbow: ['elbow', 'forearm'],
  Shoulder: ['shoulder', 'posterior-shoulder'],
  Knee: ['knee'],
  Hip: ['hip', 'glutes'],
  'Lower Back': ['lower-back'],
  Ankle: ['foot', 'heel-foot'],
  Chest: ['chest'],
  Abs: ['core'],
  Neck: ['neck', 'neck-upper-trap'],
  'Upper Back': ['upper-back-scapula'],
  Triceps: ['triceps', 'elbow-back'],
  Lats: ['lats'],
  Glutes: ['glutes'],
  Hamstrings: ['hamstrings'],
  Calves: ['calf-achilles'],
  General: ALL,
}

/** Region parts (side-agnostic ids) for one exercise. Never empty for a known region. */
export function exerciseParts(exercise, region) {
  const text = `${exercise.area ?? ''}`.toLowerCase()
  const parts = new Set()
  for (const [pattern, add] of RULES) {
    if (pattern.test(text)) add.forEach((p) => parts.add(p))
  }
  if (parts.size === 0) (REGION_DEFAULTS[region] ?? []).forEach((p) => parts.add(p))
  return parts
}

/** Strip the side suffix from an anatomyRegions id. */
export const partOf = (regionId) => regionId.replace(/-(left|right)$/, '')
