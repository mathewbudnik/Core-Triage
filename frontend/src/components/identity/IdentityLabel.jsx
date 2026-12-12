import { identityPhrase } from '../../lib/identity'
import { computePhase } from '../../lib/identity/labelRules'

/**
 * Renders the climber's plain-language identity, derived from the pentagon
 * axes — NOT proper-noun archetypes. Reads like the approved field card:
 *   "Powerful & crimp-strong."  /  "Technique is your gap."
 *
 * The behavior-derived phase ("on a heater", "cave phase") is kept as a small
 * script subtitle — it's plain language, not an archetype, and adds context.
 *
 * Variants:
 *   - 'inline'    — Hub hero strip (default)
 *   - 'card'      — Climber Card surface (larger)
 *   - 'shareable' — Sharable Card export
 */
// The phase as a sentence someone would actually say, not a tag.
const PHASE_SENTENCES = {
  'on rest': 'No sends in the last week.',
  'patience rewarded': 'Your last send took five or more tries.',
  'on a heater': 'Three new grades in the last month.',
  'promoted': 'New grade in the last day.',
  'cave phase': 'Most of your recent sends were steep. Call it a cave phase.',
  'slab phase': 'Most of your recent sends were slab or vertical. Call it a slab phase.',
}

export default function IdentityLabel({
  axes,
  recentSends = [],
  variant = 'inline',
  now = null,
}) {
  const { title, gap } = identityPhrase(axes)
  const phase = computePhase(recentSends, now || new Date())

  const sizes = {
    inline: { mainSize: 'text-2xl md:text-3xl', subSize: 'text-base' },
    compact: { mainSize: 'text-[17px]', subSize: 'text-sm' },
    card:   { mainSize: 'text-3xl md:text-4xl', subSize: 'text-lg' },
    shareable: { mainSize: 'text-4xl', subSize: 'text-xl' },
  }
  const { mainSize, subSize } = sizes[variant] || sizes.inline

  const ariaParts = [title, gap].filter(Boolean).join('. ')

  return (
    <div data-variant={variant} aria-label={`You are ${ariaParts}`}>
      <p className={`${mainSize} font-semibold leading-tight tracking-tight m-0`} style={{ color: 'rgb(var(--ct-text))' }}>
        {title}.
      </p>
      {gap && (
        <p className={`${subSize} m-0 mt-1`} style={{ color: 'rgb(var(--ct-muted))' }}>
          {gap}.
        </p>
      )}
      {phase && PHASE_SENTENCES[phase] && (
        <p className="text-[14px] text-ink-muted m-0 mt-2">{PHASE_SENTENCES[phase]}</p>
      )}
    </div>
  )
}
