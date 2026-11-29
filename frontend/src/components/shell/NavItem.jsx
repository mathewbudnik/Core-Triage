import { NavLink } from 'react-router-dom'

/**
 * One sidebar nav row. The active row is solid ink with paper text, so the
 * current page reads instantly; inactive rows are ink-soft.
 */
export default function NavItem({ to, icon: Icon, label, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[14px] transition-colors duration-100 ${
          isActive
            ? 'bg-ink text-paper font-semibold'
            : 'text-ink-soft font-medium hover:bg-ink/5 hover:text-ink'
        }`
      }
    >
      {Icon && <Icon size={17} className="shrink-0" />}
      <span className="truncate">{label}</span>
    </NavLink>
  )
}
