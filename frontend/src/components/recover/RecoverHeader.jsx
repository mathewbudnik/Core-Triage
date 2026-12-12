import { Link } from 'react-router-dom'

/**
 * Label over the page h1, with an optional New injury check button on the
 * right. `srOnly` keeps the h1 for screen readers while the page loads.
 */
export default function RecoverHeader({ title, showNewCheck = false, srOnly = false }) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4">
      <div>
        <p className="ct-label">RECOVER</p>
        <h1 className={srOnly ? 'sr-only' : 'mt-1 text-[28px] md:text-[34px] font-bold tracking-[-0.03em] leading-tight text-ink'}>
          {title}
        </h1>
      </div>
      {showNewCheck && <Link to="/triage" className="btn-secondary shrink-0">New injury check</Link>}
    </header>
  )
}
