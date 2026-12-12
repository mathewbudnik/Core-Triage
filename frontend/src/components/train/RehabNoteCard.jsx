import { Link } from 'react-router-dom'
import CardLabel from '../ui/CardLabel'

export default function RehabNoteCard({ rehab }) {
  if (!rehab?.plan || !rehab?.phase) return null
  const region = rehab.plan.region
  return (
    <div className="card p-5">
      <CardLabel>{`TRAINING AROUND YOUR ${region.toUpperCase()}`}</CardLabel>
      <p className="mt-2 text-sm text-ink-soft">
        {`Your ${region.toLowerCase()} is in phase ${rehab.phase.phase} of rehab. Skip any block that hurts it above 2 out of 10, and keep your rehab exercises going.`}
      </p>
      <Link to="/recover" className="mt-3 inline-block text-sm font-semibold text-primary">Open rehab</Link>
    </div>
  )
}
