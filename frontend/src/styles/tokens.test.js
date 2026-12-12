// @vitest-environment node
import { readFileSync } from 'node:fs'
import { it, expect } from 'vitest'
import { COLORS, contrast } from './tokens'

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' ')

it('text tokens pass 4.5:1 on card and tile', () => {
  for (const fg of ['text', 'muted', 'faint']) for (const bg of ['card', 'tile'])
    expect(contrast(COLORS[fg], COLORS[bg])).toBeGreaterThanOrEqual(4.5)
})
it('on-primary passes on primary; primary and accent pass 4.5:1 on card (used as small text)', () => {
  expect(contrast(COLORS.onPrimary, COLORS.primary)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(COLORS.primary, COLORS.card)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(COLORS.accent, COLORS.card)).toBeGreaterThanOrEqual(4.5)
})
it('danger is not mistaken for accent', () => {
  expect(COLORS.danger).not.toBe(COLORS.accent)
  expect(contrast(COLORS.danger, COLORS.card)).toBeGreaterThanOrEqual(4.5)
  // danger is the darker one: lightness differs as well as hue
  expect(contrast(COLORS.accent, COLORS.danger)).toBeGreaterThanOrEqual(1.4)
})
it('index.css variables match tokens.js', () => {
  for (const [k, v] of Object.entries(COLORS)) {
    const name = '--ct-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())
    expect(css).toContain(`${name}: ${rgb(v)};`)
  }
})
it('the contour map is gone and the browser bar is dark', () => {
  expect(css).not.toContain('topo.svg')
  expect(html).toContain('<meta name="theme-color" content="#08090a"')
})
it('the splash and PWA manifest are dark, static and solid', () => {
  const vite = readFileSync(new URL('../../vite.config.js', import.meta.url), 'utf8')
  expect(html).not.toContain('#f2ede2')
  expect(vite).not.toContain('#f2ede2')
  expect(html).not.toContain('linear-gradient')
  expect(html).not.toContain('ct-breathe')
  expect(html).not.toMatch(/animation:[^;]*infinite/)
})
