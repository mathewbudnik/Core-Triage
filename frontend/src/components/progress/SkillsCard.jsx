import Pentagon from '../identity/Pentagon'
import IdentityLabel from '../identity/IdentityLabel'
import CardLabel from '../ui/CardLabel'
import { weakestSkill } from '../../lib/progressStats'
import { skillLabel } from '../../lib/skills'

/** The five-skill pentagon with the weakest axis picked out in orange. */
export default function SkillsCard({ axes, recentSends }) {
  const weak = weakestSkill(axes)
  const hasShape = !!axes && Object.values(axes).some((v) => v)
  return (
    <div className="card p-5">
      <CardLabel>YOUR FIVE SKILLS</CardLabel>
      {hasShape && (
        <div className="mt-3 flex justify-center">
          <Pentagon axes={axes} size={220} showLabels highlight={weak} />
        </div>
      )}
      <p className={`mt-3 text-[15px] ${weak ? 'text-ink' : 'text-ink-soft'}`}>
        {weak ? (
          <>
            <span className="text-orange">{skillLabel(weak)}</span> is your weakest skill.
          </>
        ) : hasShape ? (
          'No skill stands out yet.'
        ) : (
          'Log a few sessions and your five skills show here.'
        )}
      </p>
      {weak && (
        <div className="mt-3">
          <IdentityLabel axes={axes} recentSends={recentSends} variant="compact" />
        </div>
      )}
    </div>
  )
}
