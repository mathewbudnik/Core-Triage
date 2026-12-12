// @vitest-environment node
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { it, expect } from 'vitest'

const SRC = fileURLToPath(new URL('..', import.meta.url))

const OLD_HEXES = [
  '#f2ede2', '#ebe5d8', '#d3c7aa', '#fffcf6', '#f6f1e6', '#fffdf8', '#1c1a16', '#48433a',
  '#6b6455', '#2f7d5b', '#1f5a40', '#3c7a4e', '#2c5e3b', '#c98a12', '#b8321f', '#f7f3ea',
]
const PATTERNS = [
  ...OLD_HEXES.map((h) => new RegExp(h + '(?![0-9a-f])', 'i')),
  /rgba\(\s*255,\s*252,\s*246/, /rgba\(\s*250,\s*247,\s*240/, /rgba\(\s*28,\s*26,\s*22/, /rgba\(\s*251,\s*248,\s*241/,
  /\bbg-white\b/, /\btext-black\b/, /drop-shadow\(/,
  /\bdrop-shadow-/, /shadow-\[[^\]]*rgba?\(\s*(?!0\s*,\s*0\s*,\s*0\b)/,
]

// file (relative to src) -> reason a match must stay
const ALLOW = {}

const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n)
  if (statSync(p).isDirectory()) return n === 'spike' ? [] : walk(p)
  return /\.(js|jsx)$/.test(n) && !/\.test\.(js|jsx)$/.test(n) ? [p] : []
})

it('no hard-coded light-theme colours remain in src', () => {
  const hits = []
  for (const file of walk(SRC)) {
    const rel = relative(SRC, file)
    if (rel === 'styles/tokens.js' || ALLOW[rel]) continue
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (PATTERNS.some((re) => re.test(line))) hits.push(`${rel}:${i + 1}: ${line.trim().slice(0, 100)}`)
    })
  }
  expect(hits).toEqual([])
})

// A solid green/orange fill must carry text-on-primary, not light text.
const FILL = /(?<![\w:/-])bg-(accent|accent-deep|primary|sage|sage-deep|accent2|orange|ochre|accent3)(?![\w/-])/
const LIGHT_TEXT = /(?<![\w-])text-(ink|text|white|paper)(?![\w/-])/

it('solid green/orange fills never carry light text', () => {
  const hits = []
  for (const file of walk(SRC)) {
    const rel = relative(SRC, file)
    const src = readFileSync(file, 'utf8')
    for (const m of src.matchAll(/(["'`])((?:(?!\1)[^\\]|\\.)*?)\1/gs)) {
      const [, q, body] = m
      if (q === '`' && /['"`]|\$\{/.test(body)) continue // templates: inner literals are scanned on their own
      if (FILL.test(body) && LIGHT_TEXT.test(body)) hits.push(`${rel}: ${body.trim().slice(0, 90)}`)
    }
  }
  expect(hits).toEqual([])
})

it('every allowlist entry names a reason', () => {
  for (const reason of Object.values(ALLOW)) expect(reason.length).toBeGreaterThan(10)
})
