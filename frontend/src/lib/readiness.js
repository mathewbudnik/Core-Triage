import { COLORS } from '../styles/tokens'

export const FEEL_OPTIONS = [
  { value: 1, label: 'Wrecked' },
  { value: 2, label: 'Sore' },
  { value: 3, label: 'Okay' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Fresh' },
]

export function bandColor(band) {
  if (band === 'rest') return COLORS.danger
  if (band === 'easy') return COLORS.accent
  return COLORS.primary
}
