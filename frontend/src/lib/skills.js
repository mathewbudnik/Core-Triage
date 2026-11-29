// src/lib/skills.js — single source of truth for the 5 climbing skills + colors
export const SKILLS = {
  power:     { key:'power',     label:'Power',     color:'#c0442b' },
  crimp:     { key:'crimp',     label:'Crimp',     color:'#c58a14' },
  dynamic:   { key:'dynamic',   label:'Dynamic',   color:'#2f6f9e' },
  technique: { key:'technique', label:'Technique', color:'#4f7f3a' },
  mobility:  { key:'mobility',  label:'Mobility',  color:'#8e4f86' },
}
export const SKILL_KEYS = ['power','crimp','dynamic','technique','mobility']
const INK = '#1c1a16'
export function skillColor(key) { return SKILLS[String(key||'').toLowerCase()]?.color ?? INK }
export function skillLabel(key) { return SKILLS[String(key||'').toLowerCase()]?.label ?? '' }
