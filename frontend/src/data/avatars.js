// Avatar presets: an icon from src/icons.jsx on a flat bright colour, with a
// near-black icon. No gradients or gloss.
//
// Keep `key` strings in lockstep with _ALLOWED_AVATAR_ICONS / _ALLOWED_AVATAR_COLORS
// in main.py — the server rejects anything not in those sets.

import {
  Flame, Snowflake, Mountain, Zap, Crown, Star,
  Compass, Anchor, Triangle, Tent, Sun, Moon,
} from '../icons'
import { COLORS } from '../styles/tokens'

// Kept so callers that compose `boxShadow` still get a valid value.
const HIGHLIGHT = 'none'
// Chips are bright fills so they read on the dark card; the mark on them is near-black.
const ON = COLORS.onPrimary

export const AVATAR_PRESETS = [
  { key: 'flame',     Icon: Flame,     label: 'Flame',
    bg: '#ff7a3d',
    border: '#ff7a3d',  iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'snowflake', Icon: Snowflake, label: 'Snowflake',
    bg: '#7fd4f0',
    border: '#7fd4f0',  iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'mountain',  Icon: Mountain,  label: 'Mountain',
    bg: '#c28ae6',
    border: '#c28ae6',  iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'zap',       Icon: Zap,       label: 'Zap',
    bg: '#f2ba36',
    border: '#f2ba36',  iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'crown',     Icon: Crown,     label: 'Crown',
    bg: '#ffd36e',
    border: '#ffd36e',  iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'star',      Icon: Star,      label: 'Star',
    bg: '#3ddc84',
    border: '#3ddc84',  iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'compass',   Icon: Compass,   label: 'Compass',
    bg: '#5aa9f0',
    border: '#5aa9f0',  iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'anchor',    Icon: Anchor,    label: 'Anchor',
    bg: '#9aa8b4',
    border: '#9aa8b4',  iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'triangle',  Icon: Triangle,  label: 'Triangle',
    bg: '#4fd1c5',
    border: '#4fd1c5',  iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'sparkles',  Icon: Tent,      label: 'Tent',
    bg: '#f08a6a',
    border: '#f08a6a',  iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'sun',       Icon: Sun,       label: 'Sun',
    bg: '#ffe08a',
    border: '#ffe08a',  iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'moon',      Icon: Moon,      label: 'Moon',
    bg: '#b79adf',
    border: '#b79adf',  iconColor: ON, boxShadow: HIGHLIGHT },
]

export const AVATAR_PRESET_BY_KEY = Object.fromEntries(
  AVATAR_PRESETS.map((p) => [p.key, p]),
)

// Colour overrides. Picking one replaces the preset's default colour.
export const AVATAR_COLORS = [
  { key: 'teal',     bg: '#3ecca8', border: '#3ecca8', iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'amber',    bg: '#f2ba36', border: '#f2ba36', iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'coral',    bg: '#f08a6a', border: '#f08a6a', iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'purple',   bg: '#c28ae6', border: '#c28ae6', iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'blue',     bg: '#5aa9f0', border: '#5aa9f0', iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'slate',    bg: '#9aa8b4', border: '#9aa8b4', iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'sunset',   bg: '#ff7a3d', border: '#ff7a3d', iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'ice',      bg: '#a8d8ea', border: '#a8d8ea', iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'aurora',   bg: '#6fe0a0', border: '#6fe0a0', iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'ember',    bg: '#ff5a5f', border: '#ff5a5f', iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'lime',     bg: '#b6d95a', border: '#b6d95a', iconColor: ON, boxShadow: HIGHLIGHT },
  { key: 'midnight', bg: '#8a93d6', border: '#8a93d6', iconColor: ON, boxShadow: HIGHLIGHT },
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
