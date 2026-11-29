// Curated climbing-flavored avatar presets. Each preset combines a Lucide
// icon, a multi-stop gradient background, a contrasting icon color, and a
// glossy inner highlight (boxShadow inset) for depth. Colors are drawn from
// the Almanac palette — earthy clay/ochre/sage plus a few muted pastels
// (plum, slate-blue) so the chips harmonize with the parchment UI.
//
// Keep `key` strings in lockstep with _ALLOWED_AVATAR_ICONS / _ALLOWED_AVATAR_COLORS
// in main.py — the server rejects anything not in those sets.

import {
  Flame, Snowflake, Mountain, Zap, Crown, Star,
  Compass, Anchor, Triangle, Sparkles, Sun, Moon,
} from 'lucide-react'

// Glossy inner highlight applied to every chip — gives depth without
// adding a separate overlay element. Warm cream sheen on top, soft shade below.
const HIGHLIGHT = 'inset 0 1.5px 0 rgba(253,246,234,0.4), inset 0 -1.5px 0 rgba(0,0,0,0.2)'

export const AVATAR_PRESETS = [
  { key: 'flame',     Icon: Flame,     label: 'Flame',
    bg: 'linear-gradient(135deg, #2747a8 0%, #1b347f 60%, #c98a12 100%)',
    border: 'rgba(27,52,127,0.55)',  iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'snowflake', Icon: Snowflake, label: 'Snowflake',
    bg: 'linear-gradient(135deg, #bcc9ad 0%, #3c7a4e 50%, #2f6f9e 100%)',
    border: 'rgba(60,122,78,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'mountain',  Icon: Mountain,  label: 'Mountain',
    bg: 'linear-gradient(135deg, #8e4f86 0%, #2f6f9e 55%, #3c7a4e 100%)',
    border: 'rgba(160,111,138,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'zap',       Icon: Zap,       label: 'Zap',
    bg: 'linear-gradient(135deg, #e6c886 0%, #c98a12 50%, #2747a8 100%)',
    border: 'rgba(201,138,18,0.6)',   iconColor: '#1c1a16', boxShadow: HIGHLIGHT },
  { key: 'crown',     Icon: Crown,     label: 'Crown',
    bg: 'linear-gradient(135deg, #ecd6a0 0%, #c98a12 55%, #1b347f 100%)',
    border: 'rgba(201,138,18,0.6)',   iconColor: '#1c1a16', boxShadow: HIGHLIGHT },
  { key: 'star',      Icon: Star,      label: 'Star',
    bg: 'linear-gradient(135deg, #c98a12 0%, #2747a8 50%, #8e4f86 100%)',
    border: 'rgba(39,71,168,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'compass',   Icon: Compass,   label: 'Compass',
    bg: 'linear-gradient(135deg, #3c7a4e 0%, #2f6f9e 50%, #3a566a 100%)',
    border: 'rgba(95,135,160,0.55)',  iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'anchor',    Icon: Anchor,    label: 'Anchor',
    bg: 'linear-gradient(135deg, #48433a 0%, #2f6f9e 60%, #3c7a4e 100%)',
    border: 'rgba(95,135,160,0.5)',   iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'triangle',  Icon: Triangle,  label: 'Triangle',
    bg: 'linear-gradient(135deg, #2747a8 0%, #1b347f 55%, #8e4f86 100%)',
    border: 'rgba(39,71,168,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'sparkles',  Icon: Sparkles,  label: 'Sparkles',
    bg: 'linear-gradient(135deg, #c98a12 0%, #8e4f86 50%, #3c7a4e 100%)',
    border: 'rgba(160,111,138,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'sun',       Icon: Sun,       label: 'Sun',
    bg: 'linear-gradient(135deg, #ecd6a0 0%, #c98a12 45%, #2747a8 100%)',
    border: 'rgba(201,138,18,0.6)',   iconColor: '#1c1a16', boxShadow: HIGHLIGHT },
  { key: 'moon',      Icon: Moon,      label: 'Moon',
    bg: 'linear-gradient(135deg, #8e4f86 0%, #2f6f9e 55%, #3a566a 100%)',
    border: 'rgba(160,111,138,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
]

export const AVATAR_PRESET_BY_KEY = Object.fromEntries(
  AVATAR_PRESETS.map((p) => [p.key, p]),
)

// Color overrides — first row is solids, second row is multi-tone combos.
// When a user picks one, it replaces the preset's default gradient.
export const AVATAR_COLORS = [
  // Solids
  { key: 'teal',     bg: 'linear-gradient(135deg, #bcc9ad 0%, #3c7a4e 50%, #2c5e3b 100%)', border: 'rgba(60,122,78,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'amber',    bg: 'linear-gradient(135deg, #ecd6a0 0%, #c98a12 50%, #9a7a32 100%)', border: 'rgba(201,138,18,0.6)',  iconColor: '#1c1a16', boxShadow: HIGHLIGHT },
  { key: 'coral',    bg: 'linear-gradient(135deg, #d8a596 0%, #2747a8 50%, #1b347f 100%)', border: 'rgba(39,71,168,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'purple',   bg: 'linear-gradient(135deg, #c19bb0 0%, #8e4f86 50%, #6c4a5e 100%)', border: 'rgba(160,111,138,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'blue',     bg: 'linear-gradient(135deg, #8fb0c4 0%, #2f6f9e 50%, #3a566a 100%)', border: 'rgba(95,135,160,0.55)',  iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'slate',    bg: 'linear-gradient(135deg, #a39a86 0%, #6b6455 50%, #48433a 100%)', border: 'rgba(141,132,114,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  // Multi-color combos
  { key: 'sunset',   bg: 'linear-gradient(135deg, #c98a12 0%, #2747a8 60%, #8e4f86 100%)', border: 'rgba(39,71,168,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'ice',      bg: 'linear-gradient(135deg, #bcc9ad 0%, #2f6f9e 55%, #6c4a5e 100%)', border: 'rgba(95,135,160,0.55)',  iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'aurora',   bg: 'linear-gradient(135deg, #8e4f86 0%, #3c7a4e 55%, #c98a12 100%)', border: 'rgba(160,111,138,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'ember',    bg: 'linear-gradient(135deg, #2747a8 0%, #1b347f 55%, #6c4a5e 100%)', border: 'rgba(27,52,127,0.55)',  iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'lime',     bg: 'linear-gradient(135deg, #c5d3a8 0%, #3c7a4e 55%, #2f6f9e 100%)', border: 'rgba(60,122,78,0.55)', iconColor: '#1c1a16', boxShadow: HIGHLIGHT },
  { key: 'midnight', bg: 'linear-gradient(135deg, #2f6f9e 0%, #6c4a5e 55%, #3a3a4a 100%)', border: 'rgba(108,74,94,0.55)',   iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
]

export const AVATAR_COLOR_BY_KEY = Object.fromEntries(
  AVATAR_COLORS.map((c) => [c.key, c]),
)

/**
 * Resolve a chip's visual style for a given (icon, color) pair.
 * Returns { Icon, bg, border, iconColor, boxShadow } or null if no preset chosen.
 */
export function resolveAvatar(iconKey, colorKey) {
  const preset = iconKey ? AVATAR_PRESET_BY_KEY[iconKey] : null
  if (!preset) return null
  const colorOverride = colorKey ? AVATAR_COLOR_BY_KEY[colorKey] : null
  return {
    Icon: preset.Icon,
    bg: colorOverride?.bg ?? preset.bg,
    border: colorOverride?.border ?? preset.border,
    iconColor: colorOverride?.iconColor ?? preset.iconColor,
    boxShadow: colorOverride?.boxShadow ?? preset.boxShadow ?? HIGHLIGHT,
  }
}
