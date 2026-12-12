// Dark palette. Source of truth for JS; index.css mirrors it as --ct-* RGB
// channel variables (a test keeps them in sync).
export const COLORS = {
  bg: '#08090a',
  card: '#121414',
  tile: '#1a1d1d',
  line: '#262a2a',
  text: '#f4f4f2',
  muted: '#9a9f9c',
  faint: '#808683',
  primary: '#3ddc84',
  onPrimary: '#04130b',
  accent: '#ff7a3d',
  danger: '#f04438',
}

const channel = (v) => {
  const s = v / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// WCAG 2.x contrast ratio between two #rrggbb colours.
export function contrast(fgHex, bgHex) {
  const [a, b] = [luminance(fgHex), luminance(bgHex)].sort((x, y) => y - x)
  return (a + 0.05) / (b + 0.05)
}
