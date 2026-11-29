/**
 * One ruled row inside a settings section: a title and description on the
 * left, an optional control on the right.
 */
export default function SettingsRow({ title, sub, action }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-line first:border-t">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold text-ink">{title}</p>
        {sub && <p className="text-[14px] text-ink-muted mt-0.5 break-words">{sub}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
