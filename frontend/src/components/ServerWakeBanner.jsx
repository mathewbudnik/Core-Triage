import { Loader2 } from 'lucide-react'

/**
 * Shown while the backend is cold-starting. The free hosting tier puts the
 * server to sleep after a period of no traffic; the first request then takes
 * up to about a minute.
 */
export default function ServerWakeBanner() {
  return (
    <div
      role="status"
      className="bg-ct-terra-tint border-y border-ct-terracotta/30 px-4 md:px-8 py-2.5 flex items-center justify-center gap-2 text-xs text-ct-terracotta"
    >
      <Loader2 size={14} className="shrink-0 animate-spin" />
      <span className="font-medium">Waking up the server</span>
      <span className="text-ink-soft hidden sm:inline">
        It naps when nobody's around. This can take up to a minute.
      </span>
    </div>
  )
}
