import { Link } from 'react-router-dom'
import Modal from '../ui/Modal'
import CountUp from '../ui/CountUp'
import HistoryBars from './HistoryBars'

function signed(delta) {
  if (delta > 0) return `+${delta}`
  if (delta < 0) return `−${Math.abs(delta)}`
  return '0'
}

function deltaClass(delta) {
  if (delta > 0) return 'text-primary'
  if (delta < 0) return 'text-orange'
  return 'text-muted'
}

export default function ReadinessDetail({ data, onClose, onEditCheckin }) {
  const missingPain = data.missing.some((m) => m.key === 'pain')
  return (
    <Modal
      title="Readiness"
      onClose={onClose}
      size="md"
      footer={<p className="ct-meta">Training guidance, not medical advice.</p>}
    >
      <div className="flex items-baseline gap-3">
        <span className="text-[56px] font-bold leading-none"><CountUp to={data.score} /></span>
        <span className="text-lg font-bold">{data.label}</span>
      </div>
      <p className="ct-body-soft mt-2">{data.advice}</p>

      <div className="mt-5">
        <HistoryBars history={data.history} today={data.date} />
      </div>

      <ul className="mt-5 divide-y divide-line">
        {data.factors.map((f) => (
          <li key={f.key} data-factor={f.key} className="flex items-center justify-between gap-4 py-2">
            <span className="ct-body">{f.label}</span>
            <span className={`font-semibold tabular-nums ${deltaClass(f.delta)}`}>{signed(f.delta)}</span>
          </li>
        ))}
      </ul>

      {data.missing.length > 0 && (
        <ul className="mt-3 space-y-1">
          {data.missing.map((m) => (
            <li key={m.key} className="ct-body-soft">{m.label}</li>
          ))}
        </ul>
      )}

      {data.safety && (
        <p className="mt-4 text-sm text-danger">
          <Link to="/triage" className="underline">
            Pain this high or rising is worth getting checked. See a physio or doctor, or run the injury check again.
          </Link>
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className="btn-secondary" onClick={onEditCheckin}>Change today's check-in</button>
        {missingPain && (
          <button type="button" className="btn-secondary" onClick={onEditCheckin}>Add today's pain</button>
        )}
      </div>
    </Modal>
  )
}
