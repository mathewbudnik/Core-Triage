import { Menu, Plus } from 'lucide-react'

/**
 * Top bar: page title on the left; the log button and account menu on the
 * right. A hamburger opens the drawer on small screens.
 */
export default function Header({ title, onLogClick, accountSlot, onMenuClick }) {
  return (
    <header className="flex items-center justify-between gap-3 px-4 md:px-8 h-16 border-b border-line bg-paper/90 backdrop-blur sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="md:hidden shrink-0 text-ink-soft hover:text-ink p-1 -ml-1"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <h1 className="font-serif font-semibold text-[22px] tracking-[-0.015em] leading-none text-ink truncate">
          {title}
        </h1>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <button type="button" onClick={onLogClick} className="btn-primary px-3 sm:px-4" aria-label="Log a session">
          <Plus size={16} />
          <span className="sm:hidden">Log</span>
          <span className="hidden sm:inline">Log a session</span>
        </button>
        {accountSlot}
      </div>
    </header>
  )
}
