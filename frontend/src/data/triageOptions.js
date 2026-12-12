import {
  Zap, Grip, Target, TrendingUp, Mountain, ChevronsUp, HelpCircle,
  RotateCcw, RotateCw, ArrowUp, Maximize2, AlertCircle,
} from '../icons'

export const LOWER_BODY = ['Knee', 'Hip', 'Lower Back']

// Mechanism chip labels are tuned for the body region, but the `value`
// strings must match what triage.py's rules engine recognizes
// (Hard crimp, Dynamic catch, Pocket, Asymmetric hold, Hard lock-off, etc.) —
// the classifier branches on these strings, so changing them would silently
// disable finger / shoulder / knee rules.
export const MECHANISMS = {
  upper: [
    { value: 'Hard crimp',           label: 'Gripping a small hold',  Icon: Grip       },
    { value: 'Dynamic catch',        label: 'Catching a big jump',    Icon: Zap        },
    { value: 'Pocket',               label: 'Pocket hold',            Icon: Target     },
    { value: 'High volume pulling',  label: 'Lots of climbing',       Icon: TrendingUp },
    { value: 'Steep climbing/board', label: 'Steep or overhang',      Icon: Mountain   },
    { value: 'Campusing',            label: 'No-feet moves',          Icon: ChevronsUp },
    { value: 'Unknown/other',        label: 'Not sure',               Icon: HelpCircle },
  ],
  // Finger gets its own list: labels emphasize grip mode + load type so the
  // user maps mechanism to how the injury actually happened on a hold.
  // Hard crimp → A2/A4 pulley load. Asymmetric hold → collateral ligament.
  // Dyno → sudden tendon load. Hard lock-off → flexor tendon overload.
  // Fall → jam / sprain.
  finger: [
    { value: 'Hard crimp',           label: 'Full crimp on an edge',  Icon: Grip       },
    { value: 'Asymmetric hold',      label: 'Twisted / asymmetric',   Icon: RotateCw   },
    { value: 'Pocket',               label: 'Deep pocket',            Icon: Target     },
    { value: 'Dynamic catch',        label: 'Dyno / catch',           Icon: Zap        },
    { value: 'Hard lock-off',        label: 'Hard lock-off',          Icon: ChevronsUp },
    { value: 'High volume pulling',  label: 'Lots of climbing',       Icon: TrendingUp },
    { value: 'Fall',                 label: 'Caught a hold awkwardly',Icon: AlertCircle},
    { value: 'Unknown/other',        label: 'Not sure',               Icon: HelpCircle },
  ],
  lower: [
    { value: 'Heel hook',            label: 'Heel hook',        Icon: RotateCcw  },
    { value: 'Drop knee',            label: 'Drop knee',        Icon: RotateCw   },
    { value: 'High step / rockover', label: 'High step',        Icon: ArrowUp    },
    { value: 'Stemming / bridging',  label: 'Stemming',         Icon: Maximize2  },
    { value: 'High volume climbing', label: 'Lots of climbing', Icon: TrendingUp },
    { value: 'Fall',                 label: 'A fall',           Icon: AlertCircle},
    { value: 'Unknown/other',        label: 'Not sure',         Icon: HelpCircle },
  ],
}

export const WHICH_FINGER_OPTIONS = [
  'Index', 'Middle', 'Ring', 'Pinky', 'Thumb', 'Multiple',
]

// Labels use plain anatomy a new climber can understand. The pulley
// positions (A1/A2/A4) are deliberately hidden — they're what the
// classifier maps to internally, but the chip wording should be
// findable by someone who has never heard the term "A2 pulley". Keys
// are unchanged so the backend rules still fire.
export const FINGER_LOCATION_OPTIONS = [
  { key: 'palm_base', label: 'Where finger meets palm' },
  { key: 'palm_mid',  label: 'Middle of finger (palm side)' },
  { key: 'palm_tip',  label: 'Closer to the fingertip' },
  { key: 'side',      label: 'Side of a knuckle' },
  { key: 'dorsal',    label: 'Back of the finger' },
  { key: 'whole',     label: 'Whole finger' },
]

export const GRIP_MODE_OPTIONS = [
  { key: 'full_crimp',   label: 'Full crimp' },
  { key: 'half_crimp',   label: 'Half crimp' },
  { key: 'open_hand',    label: 'Open hand / drag' },
  { key: 'pocket_1',     label: 'Pocket (1)' },
  { key: 'pocket_2',     label: 'Pocket (2)' },
  { key: 'pinch',        label: 'Pinch' },
  { key: 'sloper',       label: 'Sloper' },
  { key: 'jam',          label: 'Jam' },
  { key: 'not_climbing', label: 'Not climbing' },
]

export const ONSET_OPTIONS = [
  { value: 'Gradual', label: 'Gradual' },
  { value: 'Sudden',  label: 'Sudden'  },
]

// Mechanism chips for a body zone: Finger and lower-body zones get their own
// lists, every other zone uses the upper-body list.
export function mechanismsFor(zone) {
  if (zone === 'Finger') return MECHANISMS.finger
  if (LOWER_BODY.includes(zone)) return MECHANISMS.lower
  return MECHANISMS.upper
}
