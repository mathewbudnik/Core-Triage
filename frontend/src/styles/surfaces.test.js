// @vitest-environment node
import { readFileSync } from 'node:fs'
import { it, expect } from 'vitest'

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')

const rule = (sel, from = css) => {
  const m = from.match(new RegExp(`(^|[\\s}])${sel.replace(/[.\-]/g, '\\$&')}\\s*\\{([^}]*)\\}`, 'm'))
  return m ? m[2] : ''
}
const block = (start) => {
  const i = css.indexOf(start)
  if (i < 0) return ''
  let depth = 0
  for (let j = css.indexOf('{', i); j < css.length; j++) {
    if (css[j] === '{') depth++
    if (css[j] === '}' && --depth === 0) return css.slice(i, j + 1)
  }
  return ''
}
const flat = (s) => s.replace(/\s+/g, '')

it('ct-glass is the specified glass', () => {
  const g = flat(rule('.ct-glass'))
  expect(g).toContain('rgba(30,34,34,0.52)')
  expect(g).toContain('blur(28px)saturate(180%)')
  expect(g).toContain('1pxsolidrgba(255,255,255,0.08)')
  expect(g).toContain('inset01px0rgba(255,255,255,0.12)')
})

it.each([
  ['prefers-reduced-transparency', '@media (prefers-reduced-transparency: reduce)'],
  ['@supports not', '@supports not'],
])('%s makes glass and surfaces solid card', (_n, start) => {
  const b = block(start)
  expect(b).not.toBe('')
  for (const sel of ['.ct-glass', '.ct-glass-sheet', '.ct-surface']) {
    const r = rule(sel, b)
    expect(r, sel).toContain('background-color: rgb(var(--ct-card))')
    expect(r, sel).toContain('backdrop-filter: none')
  }
})

it('btn-primary uses on-primary text', () => {
  expect(rule('.btn-primary')).toContain('rgb(var(--ct-on-primary))')
})

it('card titles use the label style', () => {
  const l = flat(rule('.ct-label'))
  for (const s of ['font-size:11px', 'font-weight:700', 'text-transform:uppercase', 'letter-spacing:0.12em'])
    expect(l).toContain(s)
})

it('no light-theme colours remain in components', () => {
  const comp = block('@layer components')
  for (const old of ['rgba(255,252,246', '#fffcf6', '#f7f3ea', '#1c1a16', '#48433a', '#6b6455'])
    expect(comp).not.toContain(old)
})

it('nothing glows', () => {
  expect(css).not.toContain('drop-shadow(')
  for (const m of css.matchAll(/box-shadow:([^;]*);/g))
    for (const c of m[1].matchAll(/rgba\((\d+),\s*(\d+),\s*(\d+)/g)) {
      const [r, g, b] = [c[1], c[2], c[3]].map(Number)
      expect([[0, 0, 0], [255, 255, 255]]).toContainEqual([r, g, b])
    }
})
