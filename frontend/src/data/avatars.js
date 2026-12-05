// Avatar presets: an icon from src/icons.jsx on a flat colour from the app palette, with a
// contrasting icon colour. No gradients or gloss.
//
// Keep `key` strings in lockstep with _ALLOWED_AVATAR_ICONS / _ALLOWED_AVATAR_COLORS
// in main.py — the server rejects anything not in those sets.

import {
  Flame, Snowflake, Mountain, Zap, Crown, Star,
  Compass, Anchor, Triangle, Tent, Sun, Moon,
} from '../icons'

// Kept so callers that compose `boxShadow` still get a valid value.
const HIGHLIGHT = 'none'

export const AVATAR_PRESETS = [
  { key: 'flame',     Icon: Flame,     label: 'Flame',
    bg: '#1b347f',
    border: 'rgba(27,52,127,0.55)',  iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'snowflake', Icon: Snowflake, label: 'Snowflake',
    bg: '#3c7a4e',
    border: 'rgba(60,122,78,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'mountain',  Icon: Mountain,  label: 'Mountain',
    bg: '#8e4f86',
    border: 'rgba(160,111,138,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'zap',       Icon: Zap,       label: 'Zap',
    bg: '#c98a12',
    border: 'rgba(201,138,18,0.6)',   iconColor: '#1c1a16', boxShadow: HIGHLIGHT },
  { key: 'crown',     Icon: Crown,     label: 'Crown',
    bg: '#d9b45a',
    border: 'rgba(201,138,18,0.6)',   iconColor: '#1c1a16', boxShadow: HIGHLIGHT },
  { key: 'star',      Icon: Star,      label: 'Star',
    bg: '#2747a8',
    border: 'rgba(39,71,168,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'compass',   Icon: Compass,   label: 'Compass',
    bg: '#2f6f9e',
    border: 'rgba(95,135,160,0.55)',  iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'anchor',    Icon: Anchor,    label: 'Anchor',
    bg: '#48433a',
    border: 'rgba(95,135,160,0.5)',   iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'triangle',  Icon: Triangle,  label: 'Triangle',
    bg: '#3a566a',
    border: 'rgba(39,71,168,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'sparkles',  Icon: Tent,      label: 'Tent',
    bg: '#b5583a',
    border: 'rgba(160,111,138,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'sun',       Icon: Sun,       label: 'Sun',
    bg: '#e0c98f',
    border: 'rgba(201,138,18,0.6)',   iconColor: '#1c1a16', boxShadow: HIGHLIGHT },
  { key: 'moon',      Icon: Moon,      label: 'Moon',
    bg: '#6c4a5e',
    border: 'rgba(160,111,138,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
]

export const AVATAR_PRESET_BY_KEY = Object.fromEntries(
  AVATAR_PRESETS.map((p) => [p.key, p]),
)

// Colour overrides. Picking one replaces the preset's default colour.
export const AVATAR_COLORS = [
  { key: 'teal',     bg: '#3c7a4e', border: 'rgba(60,122,78,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'amber',    bg: '#c98a12', border: 'rgba(201,138,18,0.6)',  iconColor: '#1c1a16', boxShadow: HIGHLIGHT },
  { key: 'coral',    bg: '#b5583a', border: 'rgba(39,71,168,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'purple',   bg: '#8e4f86', border: 'rgba(160,111,138,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'blue',     bg: '#2f6f9e', border: 'rgba(95,135,160,0.55)',  iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'slate',    bg: '#6b6455', border: 'rgba(141,132,114,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'sunset',   bg: '#c2562b', border: 'rgba(39,71,168,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'ice',      bg: '#8fb0c4', border: 'rgba(95,135,160,0.55)',  iconColor: '#1c1a16', boxShadow: HIGHLIGHT },
  { key: 'aurora',   bg: '#2c5e3b', border: 'rgba(160,111,138,0.55)', iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'ember',    bg: '#8e1f1f', border: 'rgba(27,52,127,0.55)',  iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
  { key: 'lime',     bg: '#9bb06a', border: 'rgba(60,122,78,0.55)', iconColor: '#1c1a16', boxShadow: HIGHLIGHT },
  { key: 'midnight', bg: '#2b2f45', border: 'rgba(108,74,94,0.55)',   iconColor: '#fbf8f1', boxShadow: HIGHLIGHT },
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
