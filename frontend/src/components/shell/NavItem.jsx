import { NavLink } from 'react-router-dom'

/**
 * One sidebar nav row. The active row sits in a topo-blue tinted lens with a
 * filled icon, so the current page reads instantly; inactive rows are ink-soft.
 */
export default function NavItem({ to, icon: Icon, label, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-2.5 px-3 py-2 rounded-xl text-[14px] transition-colors duration-150 ${
          isActive
            ? 'bg-accent-tint text-accent-deep font-semibold'
            : 'text-ink-soft font-medium hover:bg-ink/5 hover:text-ink'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {Icon && <Icon size={18} weight={isActive ? 'fill' : 'regular'} className="shrink-0" />}
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  )
}
