import { bandColor } from '../../lib/readiness'
import { ChevronRight } from '../../icons'
import CardLabel from '../ui/CardLabel'
import CountUp from '../ui/CountUp'
import Ring from '../ui/Ring'

export default function ReadinessCard({ data, onOpen }) {
  return (
    <button type="button" onClick={onOpen} className="ct-surface p-5 w-full text-left block">
      <div className="flex items-center justify-between">
        <CardLabel>Readiness</CardLabel>
        <ChevronRight size={18} className="text-muted" aria-hidden="true" />
      </div>
      <div className="flex items-center gap-5 mt-3">
        <Ring size={96} stroke={9} pct={data.score} color={bandColor(data.band)} aria-label={`Readiness ${data.score} of 100`}>
          <span className="text-[28px] font-bold leading-none"><CountUp to={data.score} /></span>
        </Ring>
        <div className="min-w-0">
          <p className="text-lg font-bold">{data.label}</p>
          <p className="ct-body-soft mt-1">{data.advice}</p>
        </div>
      </div>
    </button>
  )
}
