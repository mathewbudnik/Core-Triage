import { useEffect, useRef } from 'react'
import { SETTINGS_NAV } from './SettingsSidebar'

/**
 * Mobile-only horizontal scrolling tab strip below the page header. Sticks to
 * the top so the active section is one tap away, and scrolls the active tab
 * into view as the scroll-spy advances.
 */
export default function SettingsMobileTabs({ active, onNavigate }) {
  const activeBtnRef = useRef(null)

  useEffect(() => {
    // scrollIntoView isn't implemented in jsdom; guard so tests don't crash.
    if (activeBtnRef.current && typeof activeBtnRef.current.scrollIntoView === 'function') {
      activeBtnRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    }
  }, [active])

  return (
    <div className="lg:hidden sticky top-16 z-10 -mx-5 mb-6 bg-paper border-b border-line-strong">
      <div className="flex gap-5 overflow-x-auto px-5" style={{ scrollbarWidth: 'none' }}>
        {SETTINGS_NAV.map(({ id, label, danger }) => {
          const isActive = active === id
          return (
            <button
              key={id}
              ref={isActive ? activeBtnRef : null}
              type="button"
              onClick={() => onNavigate?.(id)}
              aria-current={isActive ? 'true' : undefined}
              className={
                'flex-shrink-0 py-3 -mb-px border-b-2 text-[14px] whitespace-nowrap transition-colors ' +
                (isActive
                  ? `font-semibold ${danger ? 'border-danger text-danger' : 'border-ink text-ink'}`
                  : `border-transparent ${danger ? 'text-danger/70' : 'text-ink-muted hover:text-ink'}`)
              }
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
