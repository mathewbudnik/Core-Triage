import { dateLine, greeting } from '../../lib/homeStats'

/** Date line over the greeting. The greeting is the page's one h1. */
export default function HomeHeader({ now, displayName }) {
  return (
    <header>
      <p className="ct-label">{dateLine(now)}</p>
      <h1 className="text-[28px] md:text-[34px] font-bold tracking-[-0.03em] leading-tight text-ink mt-1">
        {greeting(now, displayName)}
      </h1>
    </header>
  )
}
