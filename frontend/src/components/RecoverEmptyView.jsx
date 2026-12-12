import { useNavigate } from 'react-router-dom'
import SectionHeading from './ui/SectionHeading'
import Photo from './ui/Photo'
import CardLabel from './ui/CardLabel'

const STEPS = [
  ['Point to it', 'Tap the spot on a body map: fingers, elbow, shoulder, and 14 more areas.'],
  ['Answer five questions', 'How it started, what you were doing, how bad it is, and what makes it worse.'],
  ['Get a plan', 'Warning signs to watch for, the likely injuries, and a rehab plan in three phases.'],
]

/**
 * Recover with no active injury: what the injury check does, a button to
 * start it, and any past checks.
 *
 * Props:
 *   pastTriage: Array<{ id, injury_area, created_at }>  (most recent first, max 5)
 */
export default function RecoverEmptyView({ pastTriage = [] }) {
  const navigate = useNavigate()

  return (
    <div className="px-4 md:px-8 py-6 md:py-10 max-w-5xl mx-auto text-ink">
      <Photo name="recover" className="mb-6" />
      <section className="ct-surface p-5 max-w-2xl">
        <CardLabel>No active injury</CardLabel>
        <p className="ct-body mt-2">
          When something flares up, the injury check takes about two minutes. It tells you when to stop and see
          someone, and when you can rehab it yourself.
        </p>
        <button type="button" onClick={() => navigate('/triage')} className="btn-primary mt-5">
          Start an injury check
        </button>
      </section>

      <div className="mt-12 grid md:grid-cols-2 gap-x-12 gap-y-12">
        <section className="ct-section">
          <SectionHeading title="How the check works" />
          <ol>
            {STEPS.map(([title, body], i) => (
              <li key={title} className="grid grid-cols-[28px,1fr] gap-3 py-3 border-b border-line last:border-b-0">
                <span className="text-[17px] font-bold text-accent ct-tnum">{i + 1}</span>
                <span>
                  <span className="block text-[15px] font-semibold text-ink">{title}</span>
                  <span className="block ct-body-soft mt-0.5">{body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="ct-section">
          <SectionHeading title="Past checks" />
          {pastTriage.length === 0 ? (
            <p className="ct-body-soft">Checks you run show up here so you can see how an injury changed.</p>
          ) : (
            <ul>
              {pastTriage.map((t) => (
                <li key={t.id} className="flex items-baseline justify-between gap-3 py-2.5 border-b border-line last:border-b-0">
                  <span className="text-[15px] font-medium text-ink">{t.injury_area}</span>
                  <span className="text-[13px] text-ink-muted ct-tnum">
                    {new Date(t.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
