import { describe, it, expect } from 'vitest'
import { SKILL_KEYS, skillColor, skillLabel } from './skills'
describe('skills', () => {
  it('has the 5 canonical skills in order', () => {
    expect(SKILL_KEYS).toEqual(['power','crimp','dynamic','technique','mobility'])
  })
  it('maps each skill to its locked color', () => {
    expect(skillColor('power')).toBe('#c0442b')
    expect(skillColor('mobility')).toBe('#8e4f86')
  })
  it('is case-insensitive and falls back to ink for unknown', () => {
    expect(skillColor('POWER')).toBe('#c0442b')
    expect(skillColor('nope')).toBe('#1c1a16')
  })
  it('labels are title-case', () => { expect(skillLabel('crimp')).toBe('Crimp') })
})
