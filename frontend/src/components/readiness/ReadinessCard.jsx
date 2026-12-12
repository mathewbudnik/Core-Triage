import { bandColor } from '../../lib/readiness'
import { useMediaQuery } from '../../hooks/useIsDesktop'
import { ChevronRight } from '../../icons'
import CardLabel from '../ui/CardLabel'
import CountUp from '../ui/CountUp'
import Ring from '../ui/Ring'

/**
 * Home's lead card: one large ring with the band label inside, the advice
 * beside it. The button opens the detail view; `extra` (the small rings)
 * sits outside the button so each keeps its own accessible name.
 */
function HeroCard({ data, onOpen, extra }) {
  // The side-by-side layout starts at lg, so the big ring waits for it too.
  const wide = useMediaQuery('(min-width: 1024px)')
  const size = wide ? 220 : 160
  return (
    <section className="ct-surface p-5 md:p-7 h-full">
      <h2 className="sr-only">Readiness</h2>
      <button
        type="button"
        onClick={onOpen}
        className="w-full flex flex-col lg:flex-row items-center gap-5 lg:gap-8 text-center lg:text-left rounded-xl"
      >
        <Ring size={size} stroke={wide ? 14 : 11} pct={data.score} color={bandColor(data.band)} aria-label={`Readiness ${data.score} of 100`}>
          <span className={`${wide ? 'text-[64px]' : 'text-[48px]'} font-bold leading-none tracking-[-0.03em]`}>
            <CountUp to={data.score} />
          </span>
          <span className="text-[13px] text-ink-soft mt-2">{data.label}</span>
        </Ring>
        <div className="min-w-0 flex-1">
          <span className="flex items-center justify-center lg:justify-start gap-1">
            <span className="ct-label" aria-hidden="true">Readiness</span>
            <ChevronRight size={14} className="text-muted" aria-hidden="true" />
          </span>
          <span className="ct-body mt-2 max-w-md block">{data.advice}</span>
        </div>
      </button>
      {extra && <div className="mt-5 lg:mt-4 lg:ml-[252px]">{extra}</div>}
    </section>
  )
}

export default function ReadinessCard({ data, onOpen, variant = 'strip', extra = null }) {
  if (variant === 'hero') return <HeroCard data={data} onOpen={onOpen} extra={extra} />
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
