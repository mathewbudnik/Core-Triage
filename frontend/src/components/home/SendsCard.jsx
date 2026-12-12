import { Link } from 'react-router-dom'
import CardLabel from '../ui/CardLabel'

/** The last three sends: grade chip, discipline, weekday. */
export default function SendsCard({ rows }) {
  return (
    <section className="ct-surface p-5 h-full">
      <div className="flex items-center justify-between">
        <CardLabel as="h2">Recent sends</CardLabel>
        <Link to="/progress" className="text-[13px] font-medium text-accent hover:underline underline-offset-4">All progress</Link>
      </div>
      {rows.length === 0 ? (
        <p className="ct-body-soft mt-3">No sends logged yet.</p>
      ) : (
        <ul aria-label="Recent sends" className="mt-2">
          {rows.map((r, i) => (
            <li key={i} className="flex items-center gap-3 py-2.5 border-b border-line last:border-b-0">
              <span className="ct-surface-flat w-10 h-10 rounded-xl flex items-center justify-center text-[14px] font-bold text-ink ct-tnum">
                {r.grade}
              </span>
              <span className="text-[15px] text-ink">{r.discipline}</span>
              <span className="ml-auto text-[13px] text-ink-muted">{r.weekday}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
