import CardLabel from '../ui/CardLabel'

const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/**
 * Seven-day adherence. Shows whether you showed up, never a verdict on
 * recovery.
 *
 * Props:
 *   last7: { count, days: bool[7] } oldest to newest, today last
 *   today: Date, the user's local date
 */
export default function LastSevenCard({ last7, today }) {
  const days = last7?.days ?? Array(7).fill(false)
  const count = last7?.count ?? 0
  const dayOf = (i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i)).getDay()
  const doneNames = days.map((on, i) => (on ? NAMES[dayOf(i)] : null)).filter(Boolean)

  return (
    <div className="card p-5">
      <CardLabel>LAST 7 DAYS</CardLabel>
      <p className="mt-2 flex items-baseline gap-2">
        <span className="text-[32px] font-bold leading-none text-ink ct-tnum">{count}</span>
        <span className="ct-body-soft">of 7 days with exercises done</span>
      </p>
      <p className="sr-only">
        {`Exercises done on ${count} of the last 7 days${doneNames.length ? `: ${doneNames.join(', ')}` : ''}.`}
      </p>
      <div className="mt-4 grid grid-cols-7 gap-2" aria-hidden="true">
        {days.map((on, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <span
              data-testid="day-tile"
              data-today={i === 6 ? 'true' : 'false'}
              className={`h-9 w-full rounded-lg ${on ? 'bg-primary' : 'bg-tile'} ${i === 6 ? 'ring-1 ring-inset ring-primary' : ''}`}
            />
            <span data-testid="day-letter" className="text-[11px] text-ink-muted">{LETTERS[dayOf(i)]}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
