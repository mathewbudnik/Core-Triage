import { skillColor, skillLabel } from '../../lib/skills'
export default function SkillTag({ skill, children, className = '' }) {
  const c = skillColor(skill)
  return <span className={`inline-block text-[12px] px-1.5 py-0.5 rounded ${className}`}
    style={{ color: c, background: `color-mix(in srgb, ${c} 18%, transparent)` }}>{children ?? skillLabel(skill)}</span>
}
