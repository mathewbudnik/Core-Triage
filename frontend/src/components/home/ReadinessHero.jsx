import { loadRing, loadRingGap, nextGradeRing } from '../../lib/homeStats'
import { COLORS } from '../../styles/tokens'
import ReadinessSection from '../readiness/ReadinessSection'
import MiniRing from './MiniRing'

const LOAD_GAP_TEXT = {
  new: 'Load: log 2 weeks to compare',
  break: 'Load: back after a break, keep logging',
  'no-duration': 'Load: add session lengths to compare',
}

/** Load and To-next-grade rings. A ring with no data isn't drawn. */
function MiniRings({ logs, apexGrade, today }) {
  const load = loadRing(logs, today)
  const next = nextGradeRing(logs, apexGrade, today)
  return (
    <div className="grid grid-cols-2 gap-3">
      {load ? (
        <MiniRing
          pct={load.pct}
          color={load.over ? COLORS.accent : COLORS.primary}
          inside={`${load.pct}%`}
          label="Load"
          value={`${load.hours} h`}
          aria-label={`Load: ${load.hours} hours this week, ${load.pct}% of your ${load.avgHours} hour weekly average`}
        />
      ) : (
        <p className="ct-surface-flat p-3 text-[13px] text-ink-soft flex items-center">
          {LOAD_GAP_TEXT[loadRingGap(logs, today)] || LOAD_GAP_TEXT.new}
        </p>
      )}
      {next && (
        <MiniRing
          pct={next.pct}
          color={COLORS.text}
          inside={next.grade}
          label={`To ${next.next}`}
          value={next.ready ? `Ready for ${next.next}` : `${Math.min(next.count, 10)} / 10`}
          small={next.ready}
          delay={0.06}
          aria-label={
            next.ready
              ? `Ready for ${next.next}: ${next.count} sends at ${next.grade} this month`
              : `${next.count} of 10 sends at ${next.grade} this month toward ${next.next}`
          }
        />
      )}
    </div>
  )
}

/** Home's lead card: readiness as a large ring, with the two small rings under the advice. */
export default function ReadinessHero({ today, logs, apexGrade }) {
  return (
    <ReadinessSection
      today={today}
      variant="hero"
      extra={<MiniRings logs={logs} apexGrade={apexGrade} today={today} />}
    />
  )
}
