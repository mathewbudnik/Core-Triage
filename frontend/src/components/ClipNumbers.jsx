import { ChevronRight } from '../icons'

/**
 * "Your numbers": the measured side of the report. Rows come from
 * lib/clipNumbersRows. Burnt orange marks the data, green stays on
 * the tappable jump buttons.
 */

function formatTime(ms) {
  const total = ms / 1000
  const m = Math.floor(total / 60)
  const s = total - m * 60
  return `${m}:${s.toFixed(1).padStart(4, '0')}`
}

function JumpButton({ ms, onJumpTo }) {
  return (
    <button
      type="button"
      onClick={() => onJumpTo?.(ms)}
      className="flex items-center gap-1 text-sm font-semibold text-accent-deep hover:text-accent bg-card border border-line-strong hover:border-accent/50 px-2 py-1 rounded-md transition-colors ct-tnum"
    >
      {formatTime(ms)}
      <ChevronRight size={10} />
    </button>
  )
}

// A source line that opens to the full reference entry when tapped.
function Source({ text, refEntry }) {
  if (!text) return null
  if (!refEntry) return <p className="text-xs text-ink-muted mt-0.5 leading-snug">{text}</p>
  const [population, validation] = (refEntry.population ?? '').split(' Validation: ')
  const { authors, year, title, url } = refEntry.source ?? {}
  return (
    <details className="mt-0.5 text-xs text-ink-muted leading-snug">
      <summary className="cursor-pointer">{text}</summary>
      <div className="mt-1.5 mb-1 pl-3 border-l border-line flex flex-col gap-1">
        {refEntry.claim && <p className="text-ink-soft">{refEntry.claim}</p>}
        {population && <p>Who: {population}</p>}
        {refEntry.setting && <p>Setting: {refEntry.setting}</p>}
        {validation && <p>Validation: {validation}</p>}
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-accent-deep hover:text-accent underline underline-offset-2"
          >
            {authors} ({year}). {title}
          </a>
        )}
      </div>
    </details>
  )
}

function Row({ row, onJumpTo }) {
  return (
    <li className="py-3 first:pt-0 last:pb-0 border-b border-line last:border-b-0">
      <p className="text-sm font-bold text-ink">{row.title}</p>
      <p className="text-xl font-bold text-[#b0562f] ct-tnum mt-0.5">{row.value}</p>
      {row.comparison && <p className="text-sm text-ink-soft mt-1 leading-snug">{row.comparison}</p>}
      <Source text={row.source} refEntry={row.sourceRef} />
      {row.notes?.map((n, i) => (
        <div key={i} className="mt-1.5">
          <p className={`text-sm leading-snug ${n.muted ? 'text-ink-muted' : 'text-ink-soft'}`}>{n.text}</p>
          <Source text={n.source} refEntry={n.sourceRef} />
        </div>
      ))}
      {row.timestamps.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {row.timestamps.map((ms) => <JumpButton key={ms} ms={ms} onJumpTo={onJumpTo} />)}
        </div>
      )}
    </li>
  )
}

/**
 * @param {Object} props
 * @param {Array} props.rows — from buildNumberRows
 * @param {{heading: string, lines: string[], leaveMs: number}|null} props.fallMove — from buildFallMove
 * @param {string|null} props.trackingNote
 * @param {(ms: number) => void} props.onJumpTo
 */
export default function ClipNumbers({ rows, fallMove, trackingNote, onJumpTo }) {
  const list = rows ?? []
  if (list.length === 0 && !trackingNote) return null
  return (
    <section className="ct-surface rounded-2xl p-4 md:p-5" aria-label="Your numbers">
      <h3 className="text-lg font-bold text-ink">Your numbers</h3>
      {list.length > 0 && (
        <ul className="mt-3">
          {list.map((row) => <Row key={row.id} row={row} onJumpTo={onJumpTo} />)}
        </ul>
      )}
      {fallMove && (
        <div className="mt-4 pt-3 border-t border-line">
          <p className="text-sm font-bold text-ink">{fallMove.heading}</p>
          <ul className="mt-1.5 flex flex-col gap-1">
            {fallMove.lines.map((line) => (
              <li key={line} className="text-sm text-ink-soft leading-snug">{line}</li>
            ))}
          </ul>
          {fallMove.leaveMs != null && (
            <div className="mt-2"><JumpButton ms={fallMove.leaveMs} onJumpTo={onJumpTo} /></div>
          )}
        </div>
      )}
      {trackingNote && <p className="text-sm text-ink-muted mt-3 leading-snug">{trackingNote}</p>}
    </section>
  )
}
