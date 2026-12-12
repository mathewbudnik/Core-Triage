import { describe, it, expect } from 'vitest'
import { COLORS, contrast } from '../styles/tokens'
import { SKILLS } from './skills'
import { TIER_TOKENS } from './tier'
import { SESSION_TYPE_COLOR } from './sessionType'
import { STYLE_COLOR } from './styleColors'
import tailwind from '../../tailwind.config.js'

const HEX = /^#[0-9a-f]{6}$/i
const live = (set) => Object.entries(set).filter(([, v]) => v.c !== 'transparent')

describe('dark data colours', () => {
  const sets = {
    tiers: live(TIER_TOKENS),
    sessionTypes: live(SESSION_TYPE_COLOR),
    styles: live(STYLE_COLOR),
  }
  for (const [name, entries] of Object.entries(sets)) {
    it.each(entries)(`${name}: %s reads as a mark on card and as text on its chip`, (_k, v) => {
      expect(v.c).toMatch(HEX)
      expect(contrast(v.c, COLORS.card)).toBeGreaterThanOrEqual(3)
      expect(contrast(v.light, v.deep)).toBeGreaterThanOrEqual(4.5)
    })
  }

  it.each(Object.entries(SKILLS))('skill %s reads as a mark on card', (_k, s) => {
    expect(contrast(s.color, COLORS.card)).toBeGreaterThanOrEqual(3)
  })

  it('tailwind skill block matches lib/skills', () => {
    for (const [k, s] of Object.entries(SKILLS)) {
      expect(tailwind.theme.extend.colors.skill[k]).toBe(s.color)
    }
  })

  it('style colours share hues with their skills', () => {
    expect(STYLE_COLOR.powerful.c).toBe(SKILLS.power.color)
    expect(STYLE_COLOR.crimpy.c).toBe(SKILLS.crimp.color)
    expect(STYLE_COLOR.dynamic.c).toBe(SKILLS.dynamic.color)
    expect(STYLE_COLOR.technical.c).toBe(SKILLS.technique.color)
    expect(STYLE_COLOR.mobility.c).toBe(SKILLS.mobility.color)
  })

  it('keeps hues in each set distinct', () => {
    for (const vals of [Object.values(SKILLS).map((s) => s.color), live(TIER_TOKENS).map(([, v]) => v.c)]) {
      expect(new Set(vals).size).toBe(vals.length)
    }
  })
})
