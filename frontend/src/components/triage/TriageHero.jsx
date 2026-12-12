import { useEffect, useRef } from 'react'
import { Check, X } from '../../icons'
import { splitBucketTitle } from '../../lib/qualifierGlossary'
import QualifierChip from './QualifierChip'
import { COLORS } from '../../styles/tokens'

const SEVERITY = {
  mild:     { color: COLORS.primary, label: 'Mild' },
  moderate: { color: COLORS.accent, label: 'Moderate' },
  severe:   { color: COLORS.danger, label: 'Severe' },
}

/**
 * The likely injury, the page's h1.
 *   - mild/moderate: severity, title, why, then what to do and what to avoid
 *   - severe:        severity, title and why only; the urgent guidance lives
 *                    in the red flag card above, and there are no self-care
 *                    actions because the next step is a clinician
 *
 * Props:
 *   severity: 'mild' | 'moderate' | 'severe'
 *   title:    headline (e.g. "Wrist flexor tendinopathy")
 *   why:      one-paragraph reasoning
 *   actions:  Array<{ kind: 'do' | 'dont', text: string }>, ignored for severe
 */
export default function TriageHero({ severity, title, why, actions = [] }) {
  const h1Ref = useRef(null)
  // A result arriving moves focus to the diagnosis.
  useEffect(() => { h1Ref.current?.focus({ preventScroll: true }) }, [])
  const s = SEVERITY[severity] || SEVERITY.moderate
  const { baseTitle, qualifier } = splitBucketTitle(title)
  const showActions = severity !== 'severe' && actions.length > 0
  const dos = actions.filter((a) => a.kind === 'do')
  const donts = actions.filter((a) => a.kind !== 'do')

  return (
    <>
      <p className="text-[14px] font-semibold" style={{ color: s.color }}>{s.label}</p>
      <h1 ref={h1Ref} tabIndex={-1} className="outline-none text-[28px] md:text-[34px] font-bold leading-tight mt-1">{baseTitle}</h1>
      {qualifier && <div className="mt-2"><QualifierChip qualifier={qualifier} /></div>}
      {why && <p className="ct-body mt-2">{why}</p>}

      {showActions && (
        <div className="mt-5 grid sm:grid-cols-2 gap-x-8 gap-y-4 pt-4 border-t border-line">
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
    </>
  )
}
