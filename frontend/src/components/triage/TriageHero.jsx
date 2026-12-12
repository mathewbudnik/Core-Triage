import { AlertTriangle, Check, X } from '../../icons'
import { splitBucketTitle } from '../../lib/qualifierGlossary'
import QualifierChip from './QualifierChip'
import { COLORS } from '../../styles/tokens'

const SEVERITY = {
  mild:     { color: COLORS.primary, label: 'Mild' },
  moderate: { color: COLORS.accent, label: 'Moderate' },
  severe:   { color: COLORS.danger, label: 'Severe' },
}

/**
 * The likely injury, at the top of the result.
 *   - mild/moderate: severity, title, why, then what to do and what to avoid
 *   - severe:        a warning block with no self-care actions, because the
 *                    next step is a clinician
 *
 * Props:
 *   severity:    'mild' | 'moderate' | 'severe'
 *   title:       headline (e.g. "Wrist flexor tendinopathy")
 *   why:         one-paragraph reasoning
 *   actions:     Array<{ kind: 'do' | 'dont', text: string }>, ignored for severe
 *   redFlagBody: severe only, the urgent guidance
 */
export default function TriageHero({ severity, title, why, actions = [], redFlagBody }) {
  const s = SEVERITY[severity] || SEVERITY.moderate

  if (severity === 'severe') {
    return (
      <section className="mb-8 pl-4 border-l-4" style={{ borderColor: s.color }}>
        <p className="flex items-center gap-1.5 text-[14px] font-semibold" style={{ color: s.color }}>
          <AlertTriangle size={15} strokeWidth={2.4} />
          See a clinician before you climb on this
        </p>
        <h2 className="text-[28px] font-bold leading-tight mt-2">{title}</h2>
        <p className="ct-body mt-2">{redFlagBody || why}</p>
      </section>
    )
  }

  const { baseTitle, qualifier } = splitBucketTitle(title)
  const dos = actions.filter((a) => a.kind === 'do')
  const donts = actions.filter((a) => a.kind !== 'do')

  return (
    <section className="mb-8">
      <p className="text-[14px] font-semibold" style={{ color: s.color }}>{s.label}</p>
      <h2 className="text-[28px] md:text-[34px] font-bold leading-tight mt-1">{baseTitle}</h2>
      {qualifier && <div className="mt-2"><QualifierChip qualifier={qualifier} /></div>}
      <p className="ct-body mt-2">{why}</p>

      {actions.length > 0 && (
        <div className="mt-5 grid sm:grid-cols-2 gap-x-8 gap-y-4 pt-4 border-t border-line-strong">
          {[['Do', dos, Check, COLORS.primary], ['Avoid', donts, X, COLORS.danger]].map(([label, list, Icon, color]) =>
            list.length > 0 && (
              <div key={label}>
                <p className="text-[13px] font-semibold text-ink-muted">{label}</p>
                <ul className="mt-1.5 space-y-1.5">
                  {list.map((a, i) => (
                    <li key={i} className="flex items-start gap-2 text-[15px] text-ink">
                      <Icon size={15} strokeWidth={2.6} className="mt-1 shrink-0" style={{ color }} />
                      {a.text}
                    </li>
                  ))}
                </ul>
              </div>
            ),
          )}
        </div>
      )}
    </section>
  )
}
