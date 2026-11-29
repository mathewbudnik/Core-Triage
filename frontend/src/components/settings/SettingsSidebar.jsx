export const SETTINGS_NAV = [
  { id: 'profile',      label: 'Profile' },
  { id: 'climbing',     label: 'Climbing' },
  { id: 'subscription', label: 'Plan' },
  { id: 'security',     label: 'Security' },
  { id: 'privacy',      label: 'Visibility' },
  { id: 'data',         label: 'Data' },
  { id: 'about',        label: 'About' },
  { id: 'danger',       label: 'Delete account', danger: true },
]

/**
 * Sticky left-rail nav (desktop only). Click smooth-scrolls via `onNavigate`.
 * The active item gets a solid ink rule on its left edge.
 */
export default function SettingsSidebar({ active, onNavigate }) {
  return (
    <aside className="hidden lg:block sticky top-[78px] self-start">
      <nav aria-label="Settings sections" className="flex flex-col border-l border-line">
        {SETTINGS_NAV.map(({ id, label, danger }) => {
          const isActive = active === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate?.(id)}
              aria-current={isActive ? 'true' : undefined}
              className={
                '-ml-px border-l-2 pl-4 py-2 text-left text-[14px] transition-colors ' +
                (isActive
                  ? `font-semibold ${danger ? 'border-danger text-danger' : 'border-ink text-ink'}`
                  : `border-transparent ${danger ? 'text-danger/70 hover:text-danger' : 'text-ink-muted hover:text-ink'}`)
              }
            >
              {label}
            </button>
          )
        })}
      </nav>
    </aside>
  )
}
