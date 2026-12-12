import { Menu, Plus } from '../../icons'

/**
 * Top bar: page title on the left; the log button and account menu on the
 * right. A hamburger opens the drawer on small screens.
 */
export default function Header({ title, onLogClick, accountSlot, onMenuClick }) {
  return (
    <header className="flex items-center justify-between gap-3 px-4 md:px-8 h-16 ct-glass border-0 border-b border-line sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="md:hidden shrink-0 text-muted hover:text-text p-1.5 -ml-1.5 rounded-full hover:bg-text/[0.06] active:scale-95 transition-transform"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        {title && (
          <h1 className="font-extrabold text-[21px] sm:text-[28px] tracking-[-0.03em] leading-[1.25] text-text truncate">
            {title}
          </h1>
        )}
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
