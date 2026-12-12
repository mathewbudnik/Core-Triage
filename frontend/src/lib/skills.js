// src/lib/skills.js — single source of truth for the 5 climbing skills + colors
import { COLORS } from '../styles/tokens'
export const SKILLS = {
  power:     { key:'power',     label:'Power',     color:'#ff6952' },
  crimp:     { key:'crimp',     label:'Crimp',     color:'#f2ba36' },
  dynamic:   { key:'dynamic',   label:'Dynamic',   color:'#53a3ea' },
  technique: { key:'technique', label:'Technique', color:'#84c757' },
  mobility:  { key:'mobility',  label:'Mobility',  color:'#bd80db' },
}
export const SKILL_KEYS = ['power','crimp','dynamic','technique','mobility']
const INK = COLORS.text
export function skillColor(key) { return SKILLS[String(key||'').toLowerCase()]?.color ?? INK }
export function skillLabel(key) { return SKILLS[String(key||'').toLowerCase()]?.label ?? '' }
