import { describe, it, expect } from 'vitest'
import { SKILLS, SKILL_KEYS, skillColor, skillLabel } from './skills'
import { COLORS } from '../styles/tokens'
describe('skills', () => {
  it('has the 5 canonical skills in order', () => {
    expect(SKILL_KEYS).toEqual(['power','crimp','dynamic','technique','mobility'])
  })
  it('maps each skill to its locked color', () => {
    expect(skillColor('power')).toBe(SKILLS.power.color)
    expect(skillColor('mobility')).toBe(SKILLS.mobility.color)
  })
  it('is case-insensitive and falls back to text colour for unknown', () => {
    expect(skillColor('POWER')).toBe(SKILLS.power.color)
    expect(skillColor('nope')).toBe(COLORS.text)
  })
  it('labels are title-case', () => { expect(skillLabel('crimp')).toBe('Crimp') })
})
